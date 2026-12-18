import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import StaticHeroSvg from './StaticHeroSvg';

function cubicBezierPoint(t, p0, p1, p2, p3) {
  const u = 1 - t;
  const tt = t * t;
  const uu = u * u;
  const uuu = uu * u;
  const ttt = tt * t;

  return {
    x: uuu * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + ttt * p3.x,
    y: uuu * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + ttt * p3.y,
  };
}

export default function HeroShuttleCanvas() {
  const canvasRef = useRef(null);
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  );
  const [paused, setPaused] = useState(false);
  const [canvasFailed, setCanvasFailed] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mq) return undefined;
    const onChange = (e) => setReducedMotion(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  useEffect(() => {
    if (reducedMotion || canvasFailed) return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext?.('2d');
    if (!ctx) {
      setCanvasFailed(true);
      return undefined;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = 460;
    const height = 220;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const p0 = { x: 46, y: 164 };
    const p1 = { x: 145, y: 164 };
    const p2 = { x: 255, y: 66 };
    const p3 = { x: 414, y: 55 };

    let rafId = null;
    let progress = 0.25;
    let lastTime = performance.now();

    const drawFrame = (now) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (!paused) {
        progress = (progress + dt * 0.14) % 1;
      }

      // Background navy gradient (#0B1B32 -> #163156)
      const grad = ctx.createLinearGradient(0, 0, width, height);
      grad.addColorStop(0, '#0B1B32');
      grad.addColorStop(1, '#163156');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Telemetry grid (IST Space Technology identity)
      ctx.strokeStyle = 'rgba(45, 212, 191, 0.1)';
      ctx.lineWidth = 1;
      for (let x = 92; x < width; x += 92) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 55; y < height; y += 55) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // Subtle orbital arc accent
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.18)';
      ctx.beginPath();
      ctx.arc(414, 55, 42, 0, Math.PI * 2);
      ctx.stroke();

      // Curved corridor road
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
      ctx.lineWidth = 16;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.bezierCurveTo(p1.x, p1.y, p2.x, p2.y, p3.x, p3.y);
      ctx.stroke();

      // Center dashed guide line
      ctx.save();
      ctx.setLineDash([8, 6]);
      ctx.strokeStyle = '#22D3EE';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.bezierCurveTo(p1.x, p1.y, p2.x, p2.y, p3.x, p3.y);
      ctx.stroke();
      ctx.restore();

      // Stop nodes
      const stops = [
        { pt: p0, label: 'Faizabad', fill: '#0D9488', r: 7 },
        { pt: cubicBezierPoint(0.5, p0, p1, p2, p3), label: 'Koral Chowk', fill: '#163156', r: 6.5, ring: '#2DD4BF' },
        { pt: p3, label: 'IST Campus', fill: '#0B1B32', r: 9, ring: '#2DD4BF' },
      ];

      stops.forEach((s) => {
        ctx.beginPath();
        ctx.arc(s.pt.x, s.pt.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = s.fill;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = s.ring || '#FFFFFF';
        ctx.stroke();

        ctx.fillStyle = '#E2E8F0';
        ctx.font = '600 11px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(s.label, s.pt.x, s.pt.y + 22);
      });

      // Low-poly shuttle moving along cubic Bezier tangent
      const pos = cubicBezierPoint(progress, p0, p1, p2, p3);
      const ahead = cubicBezierPoint(Math.min(1, progress + 0.015), p0, p1, p2, p3);
      const angle = Math.atan2(ahead.y - pos.y, ahead.x - pos.x);

      ctx.save();
      ctx.translate(pos.x, pos.y);
      ctx.rotate(angle);

      // Modern coach vector
      ctx.fillStyle = '#F8FAFC';
      ctx.strokeStyle = '#0B1B32';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(-19, -10, 38, 20, 5);
      ctx.fill();
      ctx.stroke();

      // Teal stripe & windows
      ctx.fillStyle = '#0D9488';
      ctx.fillRect(-18, 2, 36, 3);
      ctx.fillStyle = '#163156';
      ctx.fillRect(-13, -7, 10, 7);
      ctx.fillStyle = '#2DD4BF';
      ctx.fillRect(1, -7, 11, 7);

      // Wheels
      ctx.fillStyle = '#142B4A';
      ctx.beginPath();
      ctx.arc(-9, 9, 3.2, 0, Math.PI * 2);
      ctx.arc(9, 9, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Top caption
      ctx.fillStyle = '#94A3B8';
      ctx.font = '600 10px Inter, system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('CORRIDOR INTERPOLATION CANVAS • DEMO ILLUSTRATION', 14, 20);

      rafId = requestAnimationFrame(drawFrame);
    };

    rafId = requestAnimationFrame(drawFrame);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [reducedMotion, paused, canvasFailed]);

  if (reducedMotion || canvasFailed) {
    return <StaticHeroSvg />;
  }

  return (
    <div className="position-relative">
      <canvas
        ref={canvasRef}
        className="w-100 h-auto rounded border d-block"
        style={{ borderColor: 'var(--cs-border)', aspectRatio: '460 / 220' }}
        aria-label="Animated corridor illustration showing a shuttle moving toward IST Campus"
      />
      <button
        type="button"
        className="btn btn-sm btn-dark position-absolute bottom-0 end-0 m-2 opacity-90"
        onClick={() => setPaused((p) => !p)}
        aria-label={paused ? 'Play corridor animation' : 'Pause corridor animation'}
      >
        {paused ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}
      </button>
    </div>
  );
}
