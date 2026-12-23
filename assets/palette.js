try {
  const saved = localStorage.getItem('asjid-frame-palette');
  if (['violet','ember','jade'].includes(saved)) document.documentElement.dataset.palette = saved;
} catch {}
