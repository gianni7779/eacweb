document.addEventListener('submit', function (event) {
  var form = event.target;
  if (!form.matches('[data-contact-form]')) return;
  event.preventDefault();
  if (!form.reportValidity()) return;
  var status = form.querySelector('.status');
  var button = form.querySelector('button[type=submit]');
  button.disabled = true;
  status.textContent = form.dataset.sending;
  fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
    .then(function (response) { return response.ok ? response.json() : { ok: false }; })
    .then(function (result) {
      if (!result.ok) throw new Error('send failed');
      form.reset();
      status.textContent = form.dataset.success;
    })
    .catch(function () { status.textContent = form.dataset.error; })
    .finally(function () { button.disabled = false; });
});
