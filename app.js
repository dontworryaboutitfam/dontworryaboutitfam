const lightbox = document.getElementById('lightbox');
const lbImg = document.getElementById('lbImg');
const lbCaption = document.getElementById('lbCaption');
const lbClose = document.getElementById('lbClose');
const shotCards = Array.from(document.querySelectorAll('.shot-card'));
let activeLightboxIdx = -1;

function visibleShots() {
  return shotCards.filter(c => !c.classList.contains('hidden'));
}

function openShotAt(idx) {
  const list = visibleShots();
  if (!list.length) return;
  activeLightboxIdx = ((idx % list.length) + list.length) % list.length;
  const card = list[activeLightboxIdx];
  lbImg.src = card.dataset.full || '';
  lbCaption.textContent = card.dataset.caption || '';
  lightbox.classList.add('open');
  lightbox.setAttribute('aria-hidden', 'false');
}

shotCards.forEach(card => {
  card.addEventListener('click', () => {
    const idx = visibleShots().indexOf(card);
    openShotAt(idx >= 0 ? idx : 0);
  });
});

document.querySelectorAll('.filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const cat = btn.dataset.cat || 'all';
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.toggle('active', b === btn));
    shotCards.forEach(card => {
      const show = cat === 'all' || card.dataset.cat === cat;
      card.classList.toggle('hidden', !show);
    });
  });
});

function closeLightbox() {
  lightbox.classList.remove('open');
  lightbox.setAttribute('aria-hidden', 'true');
  lbImg.src = '';
  activeLightboxIdx = -1;
}

lbClose?.addEventListener('click', closeLightbox);
lightbox?.addEventListener('click', e => {
  if (e.target === lightbox) closeLightbox();
});
document.addEventListener('keydown', e => {
  if (!lightbox?.classList.contains('open')) return;
  if (e.key === 'Escape') closeLightbox();
  else if (e.key === 'ArrowRight') openShotAt(activeLightboxIdx + 1);
  else if (e.key === 'ArrowLeft') openShotAt(activeLightboxIdx - 1);
});

const menuToggle = document.getElementById('menuToggle');
const mobileMenu = document.getElementById('mobileMenu');
if (menuToggle && mobileMenu) {
  menuToggle.addEventListener('click', () => {
    const isOpen = mobileMenu.classList.toggle('open');
    menuToggle.textContent = isOpen ? '✕' : '☰';
    menuToggle.setAttribute('aria-expanded', String(isOpen));
    mobileMenu.setAttribute('aria-hidden', String(!isOpen));
  });
  mobileMenu.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      mobileMenu.classList.remove('open');
      menuToggle.textContent = '☰';
      menuToggle.setAttribute('aria-expanded', 'false');
      mobileMenu.setAttribute('aria-hidden', 'true');
    });
  });
}

const LICENSE_API = 'https://greeds-license-api.richardkinney145.workers.dev';
const orderBanner = document.getElementById('orderStatusBanner');

document.querySelectorAll('.crypto-buy').forEach(btn => {
  btn.addEventListener('click', async () => {
    const plan = btn.dataset.plan;
    const orig = btn.textContent;
    btn.disabled = true;
    btn.textContent = '⏳ Creating invoice...';
    try {
      const resp = await fetch(`${LICENSE_API}/v1/checkout/create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan })
      });
      const data = await resp.json();
      if (data.ok && data.invoice_url) {
        window.location.href = data.invoice_url;
      } else {
        if (orderBanner) {
          orderBanner.style.display = 'block';
          orderBanner.innerHTML = `⚠ ${data.error || 'Crypto checkout unavailable.'} — You can also buy directly on <a href="https://t.me/UncGreedy" target="_blank" rel="noopener" class="accent">@UncGreedy Telegram</a>.`;
        }
      }
    } catch {
      if (orderBanner) {
        orderBanner.style.display = 'block';
        orderBanner.innerHTML = `⚠ Could not reach checkout server. Message <a href="https://t.me/UncGreedy" target="_blank" rel="noopener" class="accent">@UncGreedy</a> on Telegram to purchase.`;
      }
    } finally {
      btn.disabled = false;
      btn.textContent = orig;
    }
  });
});

const orderParam = new URLSearchParams(window.location.search).get('order');
if (orderParam && orderBanner) {
  orderBanner.style.display = 'block';
  orderBanner.textContent = `⏳ Checking payment status for order ${orderParam}...`;
  (async function pollOrder() {
    try {
      const r = await fetch(`${LICENSE_API}/v1/checkout/status?order_id=${encodeURIComponent(orderParam)}`);
      const d = await r.json();
      if (d.ok && d.status === 'paid' && d.key_code) {
        orderBanner.innerHTML = `✅ Payment confirmed! Your NullTrace (${d.plan.toUpperCase()}) License Key: <code>${d.key_code}</code>`;
        return;
      }
      orderBanner.textContent = `⏳ Waiting for blockchain confirmation on order ${orderParam} (status: ${d.status || 'pending'})...`;
      setTimeout(pollOrder, 6000);
    } catch {
      orderBanner.textContent = `⏳ Checking order ${orderParam}...`;
      setTimeout(pollOrder, 8000);
    }
  })();
}
