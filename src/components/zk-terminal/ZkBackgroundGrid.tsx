/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useRef, useEffect } from "react";

class ZkPixelCell {
  width: any;
  height: any;
  ctx: any;
  x: any;
  y: any;
  color: any;
  speed: number;
  size: number;
  sizeStep: number;
  minSize: number;
  maxSizeInteger: number;
  maxSize: any;
  delay: any;
  counter: number;
  counterStep: number;
  isIdle: boolean;
  isReverse: boolean;
  isShimmer: boolean;
  constructor(canvas, ctx, x, y, color, speedBase, delay) {
    this.width = canvas.width;
    this.height = canvas.height;
    this.ctx = ctx;

    this.x = x;
    this.y = y;
    this.color = color;

    // Transition speed
    this.speed = this.getRandomValue(0.1, 0.9) * speedBase;

    this.size = 0;
    this.sizeStep = Math.random() * 0.4;

    this.minSize = 0.5;
    this.maxSizeInteger = 2;
    this.maxSize = this.getRandomValue(this.minSize, this.maxSizeInteger);

    this.delay = delay;
    this.counter = 0;
    this.counterStep = Math.random() * 4 + (this.width + this.height) * 0.01;

    this.isIdle = false;
    this.isReverse = false;
    this.isShimmer = false;
  }

  getRandomValue(min, max) {
    return Math.random() * (max - min) + min;
  }

  draw() {
    const offset = this.maxSizeInteger * 0.5 - this.size * 0.5;

    this.ctx.fillStyle = this.color;
    this.ctx.fillRect(this.x + offset, this.y + offset, this.size, this.size);
  }

  appear() {
    this.isIdle = false;

    if (this.counter <= this.delay) {
      this.counter += this.counterStep;
      return;
    }

    if (this.size >= this.maxSize) {
      this.isShimmer = true;
    }

    if (this.isShimmer) {
      this.shimmer();
    } else {
      this.size += this.sizeStep;
    }

    this.draw();
  }

  disappear() {
    this.isShimmer = false;
    this.counter = 0;

    if (this.size <= 0) {
      this.isIdle = true;
      return;
    }

    this.size -= 0.1;
    this.draw();
  }

  shimmer() {
    if (this.size >= this.maxSize) {
      this.isReverse = true;
    } else if (this.size <= this.minSize) {
      this.isReverse = false;
    }

    if (this.isReverse) {
      this.size -= this.speed;
    } else {
      this.size += this.speed;
    }
  }
}

function ZkBackgroundGrid({
  colors = ["#9ADE8B", "#7bc77c", "#5ab06d"],
  gap = 5,
  speed = 35,
  autoAnimate = false,
}) {
  const canvasRef = useRef(null);
  const cellsRef = useRef([]);
  const rafIdRef = useRef(null);
  const frameInterval = useRef(1000 / 60);
  const lastFrameTime = useRef(performance.now());
  const wrapperRef = useRef(null);

  /** Distance from cell to canvas center */
  const distanceFromCenter = (canvas, x, y) => {
    const dx = x - canvas.width / 2;
    const dy = y - canvas.height / 2;
    return Math.sqrt(dx * dx + dy * dy);
  };

  /** Re-generate cell grid */
  const generateGrid = (canvas, ctx) => {
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    // Animation speed factor
    const speedFactor = prefersReducedMotion
      ? 0
      : speed <= 0
      ? 0
      : speed >= 100
      ? 0.1
      : speed * 0.001;

    cellsRef.current = [];

    for (let x = 0; x < canvas.width; x += gap) {
      for (let y = 0; y < canvas.height; y += gap) {
        const color = colors[Math.floor(Math.random() * colors.length)];
        const distance = prefersReducedMotion
          ? 0
          : distanceFromCenter(canvas, x, y);

        /**
         * TODO: class xz phải được cung cấp:
         * new xz(canvas, ctx, xPos, yPos, color, animationSpeed, distance)
         */
        cellsRef.current.push(
          new ZkPixelCell(canvas, ctx, x, y, color, speedFactor, distance)
        );
      }
    }
  };

  /** Animation loop */
  const loop = (method, canvas, ctx) => {
    rafIdRef.current = requestAnimationFrame(() => loop(method, canvas, ctx));

    const now = performance.now();
    const delta = now - lastFrameTime.current;

    if (delta < frameInterval.current) return;

    lastFrameTime.current = now - (delta % frameInterval.current);

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for (const cell of cellsRef.current) {
      cell[method]();
    }

    // Stop when all cells are idle
    const allIdle = cellsRef.current.every((cell) => cell.isIdle);
    if (allIdle && rafIdRef.current) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
  };

  /** Trigger animation */
  const runAnimation = (method) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");

    if (!canvas || !ctx) return;

    if (rafIdRef.current) cancelAnimationFrame(rafIdRef.current);

    loop(method, canvas, ctx);
  };

  /** Resize + regenerate grid */
  const resize = () => {
    const canvas = canvasRef.current;
    const wrapper = wrapperRef.current;
    const ctx = canvas?.getContext("2d");

    if (!canvas || !ctx || !wrapper) return;

    const rect = wrapper.getBoundingClientRect();
    const w = Math.floor(rect.width);
    const h = Math.floor(rect.height);

    canvas.width = w;
    canvas.height = h;
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;

    generateGrid(canvas, ctx);
  };

  /** Setup effects */
  useEffect(() => {
    resize();

    const ro = new ResizeObserver(() => {
      resize();
      if (autoAnimate && canvasRef.current) {
        runAnimation("appear");
      }
    });

    if (wrapperRef.current) ro.observe(wrapperRef.current);

    if (autoAnimate) runAnimation("appear");

    const onEnter = () => !autoAnimate && runAnimation("appear");
    const onLeave = () => !autoAnimate && runAnimation("disappear");

    const wrapper = wrapperRef.current;

    if (wrapper && !autoAnimate) {
      wrapper.addEventListener("mouseenter", onEnter);
      wrapper.addEventListener("mouseleave", onLeave);
    }

    return () => {
      ro.disconnect();
      if (rafIdRef.current) cancelAnimationFrame(rafIdRef.current);

      if (wrapper && !autoAnimate) {
        wrapper.removeEventListener("mouseenter", onEnter);
        wrapper.removeEventListener("mouseleave", onLeave);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoAnimate, gap, speed, colors]);

  return (
    <div
      ref={wrapperRef}
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        overflow: "hidden",
        pointerEvents: "none",
        zIndex: 0,
      }}
    >
      <canvas
        ref={canvasRef}
        style={{
          display: "block",
          width: "100%",
          height: "100%",
        }}
      />
    </div>
  );
}

export default ZkBackgroundGrid;
