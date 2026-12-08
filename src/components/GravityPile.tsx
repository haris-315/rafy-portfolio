"use client";

import type { Constraint as PhysicsConstraint } from "matter-js";
import { useEffect, useRef } from "react";

type Item = { label: string; tone?: "ghost" | "signal" };

/**
 * The stack as a box of loose parts. Tags rain in when the box scrolls into view and pile up under
 * real rigid-body physics (matter-js). Grab one to drag it; let go mid-swing to throw it.
 * Scrolling the page shakes the box. Without JS, or with reduced motion, the tags sit in a plain row.
 */
export function GravityPile({ items, hint }: { items: Item[]; hint: string }) {
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const box = boxRef.current!;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let stop = () => {};
    let started = false;

    async function start() {
      started = true;
      await document.fonts.ready;
      const { Engine, Bodies, Body, Composite, Constraint, Sleeping, Vector } = await import("matter-js");
      const tags = [...box.querySelectorAll<HTMLElement>(".pile__tag")];
      // Extra solver passes keep tall stacks from sinking into each other or the walls.
      const engine = Engine.create({ enableSleeping: true, positionIterations: 12, velocityIterations: 8 });
      engine.gravity.y = 1.15;

      let W = box.clientWidth;
      let H = box.clientHeight;
      const T = 200; // wall thickness
      const floor = Bodies.rectangle(W / 2, H + T / 2, W * 4, T, { isStatic: true });
      const left = Bodies.rectangle(-T / 2, H / 2 - 600, T, H * 4, { isStatic: true });
      const right = Bodies.rectangle(W + T / 2, H / 2 - 600, T, H * 4, { isStatic: true });
      Composite.add(engine.world, [floor, left, right]);

      // Measure in the flowing layout first, then hand the tags to the physics.
      const sizes = tags.map((el) => ({ w: el.offsetWidth, h: el.offsetHeight }));
      box.classList.add("pile--live");
      const bodies = tags.map((el, i) => {
        const { w, h } = sizes[i];
        const b = Bodies.rectangle(
          w / 2 + Math.random() * Math.max(1, W - w),
          -h - i * 46 - Math.random() * 120,
          w,
          h,
          {
            chamfer: { radius: Math.min(h / 2, 28) },
            restitution: 0.32,
            friction: 0.35,
            frictionAir: 0.012,
            density: el.dataset.tone === "signal" ? 0.004 : 0.0016,
            angle: (Math.random() - 0.5) * 0.9,
          },
        );
        Body.setAngularVelocity(b, (Math.random() - 0.5) * 0.12);
        return b;
      });
      Composite.add(engine.world, bodies);

      // Dragging: a spring from the pointer to the grabbed point on the tag.
      let grab: { c: PhysicsConstraint; id: number } | null = null;
      const toLocal = (e: PointerEvent) => {
        const r = box.getBoundingClientRect();
        return { x: e.clientX - r.left, y: e.clientY - r.top };
      };
      const onDown = (e: PointerEvent) => {
        const el = (e.target as HTMLElement).closest<HTMLElement>(".pile__tag");
        if (!el || grab) return;
        const i = tags.indexOf(el);
        const b = bodies[i];
        const p = toLocal(e);
        if (e.pointerType === "touch") {
          // On touch screens a tap flicks the tag, so a finger on the pile can still scroll the page.
          Sleeping.set(b, false);
          Body.setVelocity(b, { x: (Math.random() - 0.5) * 10, y: -14 - Math.random() * 6 });
          Body.setAngularVelocity(b, (Math.random() - 0.5) * 0.4);
          return;
        }
        const offset = Vector.rotate(Vector.sub(p, b.position), -b.angle);
        const c = Constraint.create({ pointA: p, bodyB: b, pointB: offset, stiffness: 0.12, damping: 0.08, length: 0 });
        Sleeping.set(b, false);
        Composite.add(engine.world, c);
        grab = { c, id: e.pointerId };
        el.setPointerCapture(e.pointerId);
        el.classList.add("is-held");
        box.classList.add("is-grabbing");
        e.preventDefault();
      };
      const onMove = (e: PointerEvent) => {
        if (!grab || e.pointerId !== grab.id) return;
        grab.c.pointA = toLocal(e);
      };
      const onUp = (e: PointerEvent) => {
        if (!grab || e.pointerId !== grab.id) return;
        Composite.remove(engine.world, grab.c);
        grab = null;
        box.querySelector(".is-held")?.classList.remove("is-held");
        box.classList.remove("is-grabbing");
      };
      box.addEventListener("pointerdown", onDown);
      box.addEventListener("pointermove", onMove);
      box.addEventListener("pointerup", onUp);
      box.addEventListener("pointercancel", onUp);

      // Scrolling the page jolts the box, in proportion to how hard you scroll.
      let lastY = window.scrollY;
      let jolt = 0;
      const onScroll = () => {
        const dy = window.scrollY - lastY;
        lastY = window.scrollY;
        jolt += dy;
      };
      window.addEventListener("scroll", onScroll, { passive: true });

      let raf = 0;
      let visible = true;
      let last = 0;
      function frame(now: number) {
        raf = 0;
        const dt = Math.min(1000 / 30, now - (last || now - 16.7));
        last = now;
        if (Math.abs(jolt) > 6) {
          const k = Math.max(-1, Math.min(1, jolt / 120));
          for (const b of bodies) {
            if (b.position.y < H - 260) continue; // only what is resting near the floor
            Sleeping.set(b, false);
            Body.setVelocity(b, {
              x: b.velocity.x + (Math.random() - 0.5) * 4 * Math.abs(k),
              y: b.velocity.y - (4 + Math.random() * 7) * Math.abs(k),
            });
            Body.setAngularVelocity(b, b.angularVelocity + (Math.random() - 0.5) * 0.2 * Math.abs(k));
          }
        }
        jolt = 0;
        Engine.update(engine, dt);
        bodies.forEach((b, i) => {
          const { w, h } = sizes[i];
          tags[i].style.transform = `translate(${b.position.x - w / 2}px, ${b.position.y - h / 2}px) rotate(${b.angle}rad)`;
        });
        if (visible) raf = requestAnimationFrame(frame);
      }
      raf = requestAnimationFrame(frame);

      const io = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible && !raf) {
          last = 0;
          raf = requestAnimationFrame(frame);
        }
      });
      io.observe(box);

      const ro = new ResizeObserver(() => {
        const nw = box.clientWidth;
        const nh = box.clientHeight;
        if (nw === W && nh === H) return;
        W = nw;
        H = nh;
        Body.setPosition(floor, { x: W / 2, y: H + T / 2 });
        Body.setPosition(right, { x: W + T / 2, y: H / 2 - 600 });
        for (const b of bodies) {
          // Anything now outside the box drops back in from above.
          if (b.position.x > W - 10) Body.setPosition(b, { x: W * Math.random(), y: -100 });
          Sleeping.set(b, false);
        }
      });
      ro.observe(box);

      stop = () => {
        cancelAnimationFrame(raf);
        io.disconnect();
        ro.disconnect();
        window.removeEventListener("scroll", onScroll);
        box.removeEventListener("pointerdown", onDown);
        box.removeEventListener("pointermove", onMove);
        box.removeEventListener("pointerup", onUp);
        box.removeEventListener("pointercancel", onUp);
        Engine.clear(engine);
      };
    }

    // Start the rain only when the box is about to be seen, so people actually watch it fall.
    const trigger = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !started) {
          trigger.disconnect();
          start();
        }
      },
      { rootMargin: "0px 0px -20% 0px" },
    );
    trigger.observe(box);
    return () => {
      trigger.disconnect();
      stop();
    };
  }, []);

  return (
    <section className="pile" aria-label={items.map((i) => i.label).join(", ")}>
      <div className="pile__head wrap">
        <p className="label">{hint}</p>
      </div>
      <div ref={boxRef} className="pile__box">
        {items.map((item) => (
          <span key={item.label} className="pile__tag" data-tone={item.tone} data-cursor="Grab" aria-hidden>
            {item.label}
          </span>
        ))}
      </div>
    </section>
  );
}
