import { profileForAge, settingsForAge } from '../shared/defaults.js';

const $ = id => document.getElementById(id);
const send = msg => chrome.runtime.sendMessage(msg);

function showProfile() {
  const p = profileForAge($('childAge').value);
  $('profileInfo').textContent = `Profil: ${p.label}. Batas waktu hiburan ${p.apply.dailyLimitMinutes} menit/hari` +
    (p.apply.whitelistMode ? ', hanya situs pilihan orang tua.' : '.') +
    ' Semua bisa diubah nanti.';
}

$('childAge').addEventListener('input', showProfile);
showProfile();

const status = await send({ type: 'getStatus' });
if (status && status.hasPassword) {
  $('step-setup').hidden = true;
  $('step-exists').hidden = false;
}

$('setup').addEventListener('submit', async e => {
  e.preventDefault();
  const err = $('err');
  err.hidden = true;
  if ($('pw1').value !== $('pw2').value) {
    err.textContent = 'Kedua password tidak sama.';
    err.hidden = false;
    return;
  }
  const settings = settingsForAge($('childAge').value, { childName: $('childName').value.trim() });
  const r = await send({ type: 'setupPassword', password: $('pw1').value, settings });
  if (!r || !r.ok) {
    err.textContent = (r && r.error) || 'Gagal menyimpan.';
    err.hidden = false;
    return;
  }
  $('step-setup').hidden = true;
  $('step-done').hidden = false;
  const st = await send({ type: 'getStatus' });
  $('incog').hidden = Boolean(st && st.incognitoAllowed);
});
