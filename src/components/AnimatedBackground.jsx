import { useEffect, useRef, useState } from 'react';

export default function AnimatedBackground({ isTV = false }) {
  const canvasRef = useRef(null);
  const [accentColor, setAccentColor] = useState('255, 255, 255');
  const [isTVDevice, setIsTVDevice] = useState(isTV);
  const [isMobileOrTablet] = useState(() => {
    const ua = window.navigator.userAgent.toLowerCase();
    return /mobi|android|iphone|ipad|ipod|windows phone/i.test(ua) || 
           (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  });

  const orbCanvasCacheRef = useRef(null);

  useEffect(() => {
    setIsTVDevice(isTV);
  }, [isTV]);

  useEffect(() => {
    if (isTV || isTVDevice || isMobileOrTablet) return;
    // 1. Detect if it's a TV device on mount and whenever body classes change
    const checkTV = () => {
      const hasTVClass = document.body.classList.contains('tv-device');
      setIsTVDevice(hasTVClass);
      return hasTVClass;
    };
    
    checkTV();

    const bodyObserver = new MutationObserver(() => {
      checkTV();
    });
    bodyObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] });

    // 2. Read the active theme's --accent value from document root
    const updateThemeColor = () => {
      const rootStyle = window.getComputedStyle(document.documentElement);
      const accentVal = rootStyle.getPropertyValue('--accent').trim();
      if (accentVal) {
        setAccentColor(accentVal);
      }
    };

    updateThemeColor();

    const htmlObserver = new MutationObserver(() => {
      updateThemeColor();
    });
    htmlObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

    return () => {
      bodyObserver.disconnect();
      htmlObserver.disconnect();
    };
  }, []);

  const accentColorRef = useRef(accentColor);
  useEffect(() => {
    accentColorRef.current = accentColor;
    orbCanvasCacheRef.current = null; // Clear offscreen canvas cache on theme change
  }, [accentColor]);

  useEffect(() => {
    if (isTV || isTVDevice || isMobileOrTablet) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    // Track mouse coordinates
    const mouse = { x: -1000, y: -1000, targetX: -1000, targetY: -1000 };

    const handleMouseMove = (e) => {
      mouse.targetX = e.clientX;
      mouse.targetY = e.clientY;
    };

    const handleMouseLeave = () => {
      mouse.targetX = -1000;
      mouse.targetY = -1000;
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseleave', handleMouseLeave);

    // Handle high DPI displays
    const resizeCanvas = () => {
      const dpr = window.devicePixelRatio || 1;
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.scale(dpr, dpr);
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // Particle class definition
    class Particle {
      constructor() {
        this.reset();
        this.y = Math.random() * height; // initial distribution
      }

      reset() {
        this.x = Math.random() * width;
        this.y = height + 20; // start slightly offscreen bottom
        this.radius = Math.random() * 1.5 + 0.5;
        this.baseAlpha = Math.random() * 0.25 + 0.05;
        this.alpha = this.baseAlpha;
        this.vx = (Math.random() - 0.5) * 0.15;
        this.vy = -(Math.random() * 0.25 + 0.1); // slow upward drift
        this.twinkleSpeed = Math.random() * 0.01 + 0.002;
        this.twinklePhase = Math.random() * Math.PI * 2;
        this.driftX = 0;
        this.driftY = 0;
      }

      update() {
        this.twinklePhase += this.twinkleSpeed;
        // Twinkle effect
        this.alpha = this.baseAlpha + Math.sin(this.twinklePhase) * (this.baseAlpha * 0.5);
        this.alpha = Math.max(0.01, Math.min(0.4, this.alpha));

        // Basic drift
        this.x += this.vx;
        this.y += this.vy;

        // Subtle mouse reactivity (attract/repel)
        if (mouse.x > -500 && mouse.y > -500) {
          const dx = this.x - mouse.x;
          const dy = this.y - mouse.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          const maxDist = 200;

          if (dist < maxDist) {
            const force = (maxDist - dist) / maxDist;
            // Add a tiny repel offset
            this.driftX += (dx / dist) * force * 0.2;
            this.driftY += (dy / dist) * force * 0.2;
          }
        }

        // Apply mouse reaction drift with easing back to normal
        this.x += this.driftX;
        this.y += this.driftY;
        this.driftX *= 0.95;
        this.driftY *= 0.95;

        // Reset if goes offscreen top or sides
        if (this.y < -20 || this.x < -20 || this.x > width + 20) {
          this.reset();
        }
      }

      draw() {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${accentColorRef.current}, ${this.alpha})`;
        ctx.fill();
      }
    }

    // Helper to generate a pre-rendered offscreen canvas for smooth hardware-accelerated Orb drawing
    const createOrbCanvas = (color) => {
      const size = 900; // Diameter of orb (radius 450 * 2)
      const offscreen = document.createElement('canvas');
      offscreen.width = size;
      offscreen.height = size;
      const oCtx = offscreen.getContext('2d');
      if (!oCtx) return null;

      const center = size / 2;
      const gradient = oCtx.createRadialGradient(
        center, center, 0,
        center, center, 450
      );
      
      // Very low opacity so it's a subtle background wash (active theme accent color)
      gradient.addColorStop(0, `rgba(${color}, 0.07)`);
      gradient.addColorStop(0.4, `rgba(${color}, 0.03)`);
      gradient.addColorStop(0.8, `rgba(${color}, 0.005)`);
      gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');

      oCtx.fillStyle = gradient;
      oCtx.beginPath();
      oCtx.arc(center, center, 450, 0, Math.PI * 2);
      oCtx.fill();

      return offscreen;
    };

    // Orb class definition (for background bokeh blobs)
    class Orb {
      constructor(index) {
        this.index = index;
        this.radius = Math.random() * 200 + 250; // Large 250px - 450px
        this.x = Math.random() * width;
        this.y = Math.random() * height;
        
        // Easing values for smooth drifting
        this.angleX = Math.random() * Math.PI * 2;
        this.angleY = Math.random() * Math.PI * 2;
        this.speedX = Math.random() * 0.001 + 0.0005;
        this.speedY = Math.random() * 0.001 + 0.0005;
        
        // Dynamic scaling
        this.scaleX = Math.random() * 80 + 40;
        this.scaleY = Math.random() * 80 + 40;
        
        // Store initial position
        this.baseX = this.x;
        this.baseY = this.y;
      }

      update() {
        this.angleX += this.speedX;
        this.angleY += this.speedY;

        // Drift around initial spot using trigonometry
        this.x = this.baseX + Math.sin(this.angleX) * this.scaleX;
        this.y = this.baseY + Math.cos(this.angleY) * this.scaleY;

        // Mouse influence: large blobs drift slightly away from mouse
        if (mouse.x > -500 && mouse.y > -500) {
          const dx = this.x - mouse.x;
          const dy = this.y - mouse.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 400) {
            const force = (400 - dist) / 400;
            this.x += (dx / dist) * force * 15;
            this.y += (dy / dist) * force * 15;
          }
        }

        // Keep inside screen boundaries (with padding)
        const padding = -50;
        if (this.x < padding) this.baseX += 0.5;
        if (this.x > width - padding) this.baseX -= 0.5;
        if (this.y < padding) this.baseY += 0.5;
        if (this.y > height - padding) this.baseY -= 0.5;
      }

      draw() {
        if (!orbCanvasCacheRef.current) {
          orbCanvasCacheRef.current = createOrbCanvas(accentColorRef.current);
        }
        const cache = orbCanvasCacheRef.current;
        if (!cache) return;

        // Draw the cached radial gradient (extremely fast, hardware-accelerated drawing)
        ctx.drawImage(
          cache,
          this.x - this.radius,
          this.y - this.radius,
          this.radius * 2,
          this.radius * 2
        );
      }
    }

    // Initialize systems
    const particleCount = Math.min(75, Math.floor((width * height) / 20000) + 20);
    const particles = Array.from({ length: particleCount }, () => new Particle());
    const orbs = Array.from({ length: 4 }, (_, i) => new Orb(i));

    // Animation Loop
    const draw = () => {
      if (document.hidden) {
        return; // Pause execution loop entirely when tab is inactive
      }

      // Smooth mouse interpolation
      if (mouse.targetX > -500) {
        if (mouse.x === -1000) {
          mouse.x = mouse.targetX;
          mouse.y = mouse.targetY;
        } else {
          mouse.x += (mouse.targetX - mouse.x) * 0.08;
          mouse.y += (mouse.targetY - mouse.y) * 0.08;
        }
      } else {
        mouse.x = -1000;
        mouse.y = -1000;
      }

      ctx.clearRect(0, 0, width, height);

      // 1. Draw orbs
      orbs.forEach((orb) => {
        orb.update();
        orb.draw();
      });

      // 2. Draw dust particles
      particles.forEach((particle) => {
        particle.update();
        particle.draw();
      });

      animationFrameId = requestAnimationFrame(draw);
    };

    draw();

    const handleVisibilityChange = () => {
      if (!document.hidden) {
        // Resume loop when active
        cancelAnimationFrame(animationFrameId);
        animationFrameId = requestAnimationFrame(draw);
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      cancelAnimationFrame(animationFrameId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseleave', handleMouseLeave);
      window.removeEventListener('resize', resizeCanvas);
    };
  }, [isTVDevice, isTV, isMobileOrTablet]);

  // Hide the canvas element completely on TV, mobile, and tablet devices to optimize performance
  if (isTV || isTVDevice || isMobileOrTablet) return null;

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'fixed',
        inset: 0,
        width: '100%',
        height: '100%',
        zIndex: -1,
        pointerEvents: 'none',
      }}
    />
  );
}
