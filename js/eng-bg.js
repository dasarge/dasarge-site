(function () {
  const canvas = document.getElementById('eng-bg');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let w = 0, h = 0, dpr = 1, t = 0;

  function resize() {
    const rect = canvas.parentElement.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = rect.width;
    h = rect.height;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawGrid(offsetX, offsetY) {
    const step = 36;
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(148, 189, 240, 0.065)';
    ctx.beginPath();
    for (let x = (offsetX % step) - step; x < w + step; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    for (let y = (offsetY % step) - step; y < h + step; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();

    const major = step * 4;
    ctx.strokeStyle = 'rgba(148, 189, 240, 0.11)';
    ctx.beginPath();
    for (let x = (offsetX % major) - major; x < w + major; x += major) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    for (let y = (offsetY % major) - major; y < h + major; y += major) {
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();
  }

  function drawCadWireframe(cx, cy, radius, angle) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = 'rgba(126, 184, 247, 0.22)';
    ctx.lineWidth = 1.2;

    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.68, 0, Math.PI * 2);
    ctx.moveTo(-radius * 1.22, 0);
    ctx.lineTo(radius * 1.22, 0);
    ctx.moveTo(0, -radius * 1.22);
    ctx.lineTo(0, radius * 1.22);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.save();
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeRect(-radius * 0.06, -radius * 0.36, radius * 0.12, radius * 0.08);

    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const bx = Math.cos(a) * radius * 0.68;
      const by = Math.sin(a) * radius * 0.68;
      ctx.beginPath();
      ctx.arc(bx, by, radius * 0.1, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    ctx.strokeStyle = 'rgba(201, 130, 43, 0.28)';
    ctx.beginPath();
    ctx.moveTo(-radius, -radius * 1.05);
    ctx.lineTo(-radius, -radius * 1.32);
    ctx.moveTo(radius, -radius * 1.05);
    ctx.lineTo(radius, -radius * 1.32);
    ctx.moveTo(-radius, -radius * 1.24);
    ctx.lineTo(radius, -radius * 1.24);
    ctx.stroke();
    ctx.restore();
  }

  function drawDataNormalization(startX, startY, width, height, phase) {
    ctx.save();
    const rows = Math.max(4, Math.min(6, Math.floor(height / 38)));
    const rowGap = height / (rows + 1);
    const midX = startX + width * 0.48;

    ctx.strokeStyle = 'rgba(201, 130, 43, 0.32)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(midX, startY);
    ctx.lineTo(midX, startY + height);
    ctx.stroke();

    for (let i = 0; i < rows; i++) {
      const y = startY + rowGap * (i + 1);
      const drift = Math.sin(phase * 1.4 + i * 1.3) * 14;

      ctx.fillStyle = 'rgba(148, 189, 240, 0.14)';
      ctx.fillRect(startX + drift, y - 5, width * 0.16, 10);
      ctx.fillRect(startX + width * 0.2 + drift * 0.7, y - 5, width * 0.18, 10);

      ctx.strokeStyle = 'rgba(201, 130, 43, 0.22)';
      ctx.beginPath();
      ctx.moveTo(startX + width * 0.4 + drift * 0.5, y);
      ctx.lineTo(midX, y);
      ctx.stroke();

      ctx.fillStyle = 'rgba(110, 205, 155, 0.18)';
      const colStart = midX + 18;
      const colW = (width * 0.46) / 3 - 8;
      for (let c = 0; c < 3; c++) {
        ctx.fillRect(colStart + c * (colW + 8), y - 5, colW, 10);
      }

      const p = ((phase * 0.35 + i * 0.17) % 1);
      const px = startX + p * width;
      ctx.fillStyle = p < 0.48 ? 'rgba(201, 130, 43, 0.55)' : 'rgba(110, 205, 155, 0.55)';
      ctx.beginPath();
      ctx.arc(px, y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function render() {
    ctx.clearRect(0, 0, w, h);
    drawGrid(t * 8, t * 4);
    const radius = Math.max(46, Math.min(w * 0.14, h * 0.32));
    drawCadWireframe(w * 0.14, h * 0.44, radius, t * 0.18);
    if (w > 640) {
      drawDataNormalization(w * 0.54, h * 0.14, w * 0.40, h * 0.72, t);
    }
    if (!reducedMotion) {
      t += 0.016;
      requestAnimationFrame(render);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  render();
})();