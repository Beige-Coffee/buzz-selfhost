"""Check an AMD SEV-SNP attestation report from an AWS instance, on the owner's computer.

Usage: python3 -I verify-snp.py report.bin vlek.pem nonce.bin [ovmf-measurement-hex ...]

- Fetches AMD's VLEK certificate chain for Milan (ARK, then ASVK) straight from AMD.
- Checks ARK signs itself and ASVK, ASVK signs the VLEK, and the VLEK signs the report.
- Checks the report carries the random value made on this computer, and that debug is off.
- Prints the launch measurement, and compares it with any expected values given.
Report layout: AMD SEV-SNP firmware ABI, ATTESTATION_REPORT (signature at 0x2A0).
"""
import struct
import sys
import urllib.request

from cryptography import x509
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.asymmetric import ec, padding
from cryptography.hazmat.primitives.asymmetric.utils import encode_dss_signature

CHAIN_URL = "https://kdsintf.amd.com/vlek/v1/Milan/cert_chain"
ok = True


def check(cond, msg):
    global ok
    print(("PASS  " if cond else "FAIL  ") + msg)
    ok = ok and cond


def pss_verify(issuer, cert):
    try:
        issuer.public_key().verify(
            cert.signature,
            cert.tbs_certificate_bytes,
            padding.PSS(mgf=padding.MGF1(hashes.SHA384()), salt_length=48),
            hashes.SHA384(),
        )
        return True
    except Exception:
        return False


def main():
    report_path, vlek_path, nonce_path, *expected = sys.argv[1:]
    report = open(report_path, "rb").read()
    nonce = open(nonce_path, "rb").read()
    vlek = x509.load_pem_x509_certificate(open(vlek_path, "rb").read())
    chain = x509.load_pem_x509_certificates(urllib.request.urlopen(CHAIN_URL, timeout=30).read())
    by_cn = {c.subject.get_attributes_for_oid(x509.NameOID.COMMON_NAME)[0].value: c for c in chain}
    ark = next(c for n, c in by_cn.items() if n.startswith("ARK"))
    asvk = next(c for n, c in by_cn.items() if n.startswith("SEV-VLEK") or n.startswith("ASVK"))
    print("chain     " + ", ".join(sorted(by_cn)) + " from " + CHAIN_URL)
    check(pss_verify(ark, ark), "ARK signs itself")
    check(pss_verify(ark, asvk), "ARK signs ASVK")
    check(pss_verify(asvk, vlek), "ASVK signs the VLEK from the server")

    check(len(report) >= 0x4A0, f"report is {len(report)} bytes")
    version, guest_svn, policy = struct.unpack_from("<IIQ", report, 0)
    vmpl, sig_algo = struct.unpack_from("<II", report, 0x30)
    report_data = report[0x50:0x90]
    measurement = report[0x90:0xC0]
    r = int.from_bytes(report[0x2A0:0x2A0 + 72], "little")
    s = int.from_bytes(report[0x2A0 + 72:0x2A0 + 144], "little")
    check(sig_algo == 1, f"signature algorithm {sig_algo} (1 = ECDSA P-384 with SHA-384)")
    try:
        vlek.public_key().verify(encode_dss_signature(r, s), report[:0x2A0], ec.ECDSA(hashes.SHA384()))
        signed = True
    except Exception:
        signed = False
    check(signed, "the VLEK signs the report")
    check(report_data == nonce, "the report carries the random value made here")
    check(not (policy >> 19) & 1, f"debug is off (policy 0x{policy:x})")
    print(f"version   {version}, guest SVN {guest_svn}, VMPL {vmpl}")
    print(f"measure   {measurement.hex()}")
    if expected:
        check(measurement.hex() in [e.lower() for e in expected], "the measurement matches AWS's published firmware")
    print("RESULT    " + ("PASS" if ok else "FAIL"))
    sys.exit(0 if ok else 1)


main()
