// What every page of the site does: the header's reading progress, and sections fading in.

/** The slim header: reading progress. */
export function mountHeader(): void {
  const bar = document.querySelector<HTMLElement>(".hd-progress i");
  const onScroll = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    if (bar) bar.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`;
    document.body.classList.toggle("scrolled", scrollY > 8);
  };
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();
}

/** Fade sections in as they arrive. Not on phones: there it reads as lag while you scroll. */
export function mountReveal(): void {
  if (matchMedia("(prefers-reduced-motion: reduce), (max-width: 760px)").matches) return;
  const els = document.querySelectorAll<HTMLElement>(".reveal");
  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("in");
          io.unobserve(e.target);
        }
      }),
    { rootMargin: "0px 0px -12% 0px" },
  );
  els.forEach((el) => io.observe(el));
  document.body.classList.add("reveal-on");
}
