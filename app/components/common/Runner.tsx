"use client";

import { useEffect, useRef } from "react";
import { useLoading } from "../../contexts/LoadingContext";

// Eleven drawings of one full stride, side by side in /runner-v01.webp.
const FRAMES = 11;

/**
 * The run cycle from the loading screen, as a small figure along the bottom
 * edge. He shows how far down the page you are: scroll and he runs to keep up,
 * scroll back and he turns round. Clicking him goes back to the top.
 *
 * His legs follow the ground he covers, not a clock, so his stride always
 * matches his speed and he never slides. Nothing runs while the page is still.
 */
export default function Runner() {
  const { isLoading } = useLoading();
  const ref = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || isLoading) return;
    const sprite = el.firstElementChild as HTMLElement;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Starts just off the left edge, so the first thing he does is run on.
    let x = -(el.offsetLeft + el.offsetWidth);
    let target = 0;
    let frame = 0;
    let last = 0;
    let covered = 0;

    const tick = (now: number) => {
      frame = 0;
      const distance = target - x;
      if (still || Math.abs(distance) < 0.75) {
        x = target;
        el.style.transform = `translate3d(${x}px, 0, 0)`;
        return;
      }
      // Faster the further behind he is, in pixels per millisecond, up to a
      // sprint his legs can still be seen making.
      const elapsed = Math.min(40, last ? now - last : 16);
      last = now;
      const speed = Math.min(Math.max(Math.abs(distance) * 0.008, 0.12), 1.2);
      const moved = Math.min(Math.abs(distance), speed * elapsed);
      x += Math.sign(distance) * moved;
      covered += moved;

      // One stride is about two and a half times his height.
      const stride = sprite.offsetHeight * 2.5;
      const drawing = Math.floor((covered / stride) * FRAMES) % FRAMES;
      sprite.style.backgroundPositionX = `${-drawing * sprite.offsetWidth}px`;
      el.style.transform = `translate3d(${x}px, 0, 0)`;
      el.toggleAttribute("data-back", distance < 0);
      frame = requestAnimationFrame(tick);
    };

    const update = () => {
      const root = document.documentElement;
      const range = root.scrollHeight - root.clientHeight;
      const progress =
        range > 0 ? Math.min(1, Math.max(0, window.scrollY / range)) : 0;
      const room = root.clientWidth - el.offsetWidth - el.offsetLeft * 2;
      target = progress * Math.max(0, room);
      if (!frame) {
        last = 0;
        frame = requestAnimationFrame(tick);
      }
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    // The page changes height when it's filtered or another page opens.
    const observer = new ResizeObserver(update);
    observer.observe(document.body);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      observer.disconnect();
    };
  }, [isLoading]);

  return (
    <button
      ref={ref}
      type="button"
      className="runner"
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      aria-label="Back to the top"
      title="Back to the top"
      style={isLoading ? { visibility: "hidden" } : undefined}
    >
      <span className="runner-sprite" aria-hidden="true" />
    </button>
  );
}
