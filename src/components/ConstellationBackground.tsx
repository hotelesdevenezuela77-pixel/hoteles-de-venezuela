import { useEffect, useRef } from "react";

const BLOCKED_NODE_ROUTES = ["/mis-negocios", "/panel-propietario", "/panel-turista"];

export function ConstellationBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isBlockedRoute =
    typeof window !== "undefined" &&
    BLOCKED_NODE_ROUTES.some(
      (prefix) =>
        window.location.pathname === prefix ||
        window.location.pathname.startsWith(`${prefix}/`)
    );

  useEffect(() => {
    if (isBlockedRoute) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId: number;
    let width = 800;
    let height = 300;

    const particles: Array<{
      x: number;
      y: number;
      vx: number;
      vy: number;
      radius: number;
    }> = [];

    const updateSize = () => {
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      width = canvas.width = rect.width || canvas.offsetWidth || 800;
      height = canvas.height = rect.height || canvas.offsetHeight || 300;
      
      // Re-populate if empty
      if (particles.length === 0) {
        const particleCount = 65;
        for (let i = 0; i < particleCount; i++) {
          particles.push({
            x: Math.random() * width,
            y: Math.random() * height,
            vx: (Math.random() - 0.5) * 0.5,
            vy: (Math.random() - 0.5) * 0.5,
            radius: Math.random() * 2 + 1.5
          });
        }
      }
    };

    updateSize();
    const timer = setTimeout(updateSize, 150);

    const handleResize = () => {
      updateSize();
    };
    window.addEventListener("resize", handleResize);

    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      // Draw connections
      ctx.strokeStyle = "rgba(0, 250, 255, 0.35)";
      ctx.lineWidth = 1.2;
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < 130) {
            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.stroke();
          }
        }
      }

      // Draw and update particles
      ctx.fillStyle = "rgba(255, 0, 150, 0.8)";
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();

        p.x += p.vx;
        p.y += p.vy;

        if (p.x < 0 || p.x > width) p.vx *= -1;
        if (p.y < 0 || p.y > height) p.vy *= -1;
      }

      animationFrameId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener("resize", handleResize);
    };
  }, [isBlockedRoute]);

  if (isBlockedRoute) return null;

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none"
      style={{ display: "block", zIndex: 1 }}
    />
  );
}
