'use strict';

(function () {
  let vehiclesList = [];
  let idPhotoDataUrl = '';
  let cameraStream = null;
  let hasDrawnSignature = false;

  const tzInput = document.getElementById('tz');
  const tzFeedback = document.getElementById('tzFeedback');
  const isPassportCb = document.getElementById('isPassportCb');
  const fnameInput = document.getElementById('Fname');
  const lnameInput = document.getElementById('Lname');
  const phoneInput = document.getElementById('phone');
  const phoneFeedback = document.getElementById('phoneFeedback');
  const amountInput = document.getElementById('amount');
  const container = document.getElementById('numVehicleContainer');
  const datalist = document.getElementById('sigVehiclesDatalist');

  // ---- LIVE ID & PHONE VALIDATION ----
  let tzTouched = false;
  let phoneTouched = false;

  function applyFieldState(inputEl, msgEl, result, showErrorNow) {
    inputEl.classList.remove('input-valid', 'input-invalid');
    msgEl.classList.remove('ok', 'err');
    if (!inputEl.value.trim() && !showErrorNow) {
      msgEl.textContent = '';
      return result;
    }
    if (result.ok) {
      inputEl.classList.add('input-valid');
      msgEl.classList.add('ok');
      msgEl.textContent = '✓ תקין';
    } else if (showErrorNow) {
      inputEl.classList.add('input-invalid');
      msgEl.classList.add('err');
      msgEl.textContent = result.error;
    } else {
      msgEl.textContent = '';
    }
    return result;
  }

  function checkTzField(forceShowError = false) {
    const isPassport = Boolean(isPassportCb && isPassportCb.checked);
    const res = validateIsraeliId(tzInput.value, isPassport);
    const digitsLen = tzInput.value.replace(/[\s-]/g, '').length;
    const shouldShow = forceShowError || tzTouched || (!isPassport && digitsLen >= 9) || (isPassport && digitsLen >= 5);
    return applyFieldState(tzInput, tzFeedback, res, shouldShow);
  }

  function checkPhoneField(forceShowError = false) {
    const res = validateIsraeliPhone(phoneInput.value);
    const digitsLen = phoneInput.value.replace(/[\s\-()+]/g, '').length;
    const shouldShow = forceShowError || phoneTouched || digitsLen >= 10;
    return applyFieldState(phoneInput, phoneFeedback, res, shouldShow);
  }

  function resetValidationStates() {
    tzTouched = false;
    phoneTouched = false;
    [tzInput, phoneInput].forEach((el) => el.classList.remove('input-valid', 'input-invalid'));
    [tzFeedback, phoneFeedback].forEach((el) => {
      el.classList.remove('ok', 'err');
      el.textContent = '';
    });
    if (isPassportCb) {
      isPassportCb.checked = false;
      tzInput.inputMode = 'numeric';
      tzInput.placeholder = 'הקלד ת.ז (9 ספרות)';
    }
  }

  tzInput.addEventListener('input', () => checkTzField(false));
  tzInput.addEventListener('blur', () => {
    if (tzInput.value.trim()) tzTouched = true;
    checkTzField(tzTouched);
  });

  phoneInput.addEventListener('input', () => checkPhoneField(false));
  phoneInput.addEventListener('blur', () => {
    if (phoneInput.value.trim()) phoneTouched = true;
    checkPhoneField(phoneTouched);
  });

  if (isPassportCb) {
    isPassportCb.addEventListener('change', () => {
      const passport = isPassportCb.checked;
      tzInput.inputMode = passport ? 'text' : 'numeric';
      tzInput.placeholder = passport ? 'הקלד מספר דרכון' : 'הקלד ת.ז (9 ספרות)';
      if (tzInput.value.trim()) {
        tzTouched = true;
        checkTzField(true);
      }
    });
  }

  // ---- LOAD BRANDING, WAIVER & AVAILABLE VEHICLES ----
  async function initData() {
    try {
      const [branding, waiver, vehicles] = await Promise.all([
        loadSiteBranding(),
        apiFetch('/api/public/waiver'),
        apiFetch('/api/public/vehicles-available')
      ]);
      if (branding) {
        const logoImg = document.getElementById('sigBusinessLogo');
        const titleEl = document.getElementById('sigBusinessTitle');
        if (logoImg && branding.logoUrl) {
          logoImg.src = branding.logoUrl;
          logoImg.alt = branding.businessName || 'לוגו';
        }
        if (titleEl && branding.businessName) {
          titleEl.textContent = branding.businessName;
        }
        if (branding.businessName) {
          document.title = `טופס החתמה דיגיטלי — ${branding.businessName}`;
        }
      }
      document.getElementById('text').innerHTML = waiver.html || '';
      vehiclesList = vehicles || [];
      datalist.innerHTML = vehiclesList
        .map((v) => {
          if (isGenericPlateNum(v.num)) {
            return `<option value="0000">כלי ללא לוחית — בחירת סוג כלי</option>`;
          }
          return `<option value="${escapeHtml(v.num)}">${escapeHtml(`${v.name} (${v.type}) ${v.limited === 0 || v.available ? 'פנוי' : 'עסוק'}`)}</option>`;
        })
        .join('');
    } catch (err) {
      document.getElementById('text').textContent = 'שגיאה בטעינת כתב השחרור';
    }
  }

  // ---- AUTO-FILL EXISTING CLIENT BY TZ ----
  tzInput.addEventListener('change', async () => {
    const tz = tzInput.value.replace(/[\s-]/g, '').trim();
    if (!tz) return;
    try {
      const res = await apiFetch(`/api/public/client-lookup?tz=${encodeURIComponent(tz)}`);
      if (res.found && res.client) {
        if (!fnameInput.value) fnameInput.value = res.client.name || '';
        if (!lnameInput.value) lnameInput.value = res.client.family || '';
        if (!phoneInput.value && res.client.phone) {
          phoneInput.value = res.client.phone;
          phoneTouched = true;
          checkPhoneField(true);
        }
      }
    } catch {}
  });

  // ---- ID PHOTO UPLOAD & CAMERA CAPTURE (CAMERA DEFAULT + FILE UPLOAD) ----
  const cameraInput = document.getElementById('cameraInput');
  const uploadInput = document.getElementById('uploadImage');
  const startCameraBtn = document.getElementById('startCamera');
  const captureBtn = document.getElementById('capturePhoto');
  const cancelCameraBtn = document.getElementById('cancelCameraBtn');
  const replacePhotoBtn = document.getElementById('replacePhotoBtn');
  const videoEl = document.getElementById('cameraVideo');
  const previewEl = document.getElementById('idPhotoPreview');
  const idDefaultState = document.getElementById('idDefaultState');
  const idCameraState = document.getElementById('idCameraState');
  const idPreviewState = document.getElementById('idPreviewState');

  function isMobileOrTablet() {
    return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) ||
      (navigator.maxTouchPoints > 1 && /Macintosh/i.test(navigator.userAgent));
  }

  function setIdPhotoUiState(mode) {
    idDefaultState.style.display = mode === 'default' ? 'flex' : 'none';
    idCameraState.style.display = mode === 'camera' ? 'flex' : 'none';
    idPreviewState.style.display = mode === 'preview' ? 'flex' : 'none';
  }

  function stopCamera() {
    if (cameraStream) {
      cameraStream.getTracks().forEach((t) => t.stop());
      cameraStream = null;
    }
    videoEl.srcObject = null;
  }

  function compressImageToJpeg(imgSource, maxDim = 1100, quality = 0.78) {
    const w = imgSource.videoWidth || imgSource.naturalWidth || imgSource.width || 800;
    const h = imgSource.videoHeight || imgSource.naturalHeight || imgSource.height || 600;
    const scale = Math.min(1, maxDim / Math.max(w, h));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w * scale));
    c.height = Math.max(1, Math.round(h * scale));
    c.getContext('2d').drawImage(imgSource, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', quality);
  }

  function showCapturedPreview(dataUrl) {
    idPhotoDataUrl = dataUrl;
    previewEl.src = dataUrl;
    stopCamera();
    setIdPhotoUiState('preview');
  }

  function handleSelectedIdFile(file) {
    if (!file) return;
    stopCamera();
    const reader = new FileReader();
    reader.onload = () => {
      const rawUrl = String(reader.result || '');
      const img = new Image();
      img.onload = () => showCapturedPreview(compressImageToJpeg(img));
      img.onerror = () => showCapturedPreview(rawUrl);
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  }

  if (cameraInput) {
    cameraInput.addEventListener('change', () => handleSelectedIdFile(cameraInput.files?.[0]));
  }
  uploadInput.addEventListener('change', () => handleSelectedIdFile(uploadInput.files?.[0]));

  startCameraBtn.addEventListener('click', async () => {
    // On phones & tablets, open native rear camera directly
    if (isMobileOrTablet() && cameraInput) {
      cameraInput.click();
      return;
    }
    // On desktop/laptop, open live webcam directly; fall back to file picker if unavailable
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      try {
        cameraStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
          audio: false
        });
        videoEl.srcObject = cameraStream;
        setIdPhotoUiState('camera');
        return;
      } catch {
        // Fallback below
      }
    }
    const res = await Swal.fire({
      icon: 'info',
      title: 'לא נמצאה מצלמה פעילה',
      text: 'ניתן להעלות תמונה קיימת של תעודת הזהות מהמכשיר.',
      showCancelButton: true,
      confirmButtonText: 'בחר קובץ להעלאה',
      cancelButtonText: 'ביטול'
    });
    if (res.isConfirmed) {
      uploadInput.click();
    }
  });

  cancelCameraBtn.addEventListener('click', () => {
    stopCamera();
    setIdPhotoUiState(idPhotoDataUrl ? 'preview' : 'default');
  });

  captureBtn.addEventListener('click', () => {
    if (!videoEl.videoWidth) return;
    showCapturedPreview(compressImageToJpeg(videoEl));
  });

  replacePhotoBtn.addEventListener('click', () => {
    idPhotoDataUrl = '';
    if (cameraInput) cameraInput.value = '';
    uploadInput.value = '';
    setIdPhotoUiState('default');
  });

  // ---- SIGNATURE PAD CANVAS ----
  const canvas = document.getElementById('canvas');
  const ctx = canvas.getContext('2d');
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  let drawing = false;

  function getPoint(e) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY
    };
  }

  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    drawing = true;
    hasDrawnSignature = true;
    const pt = getPoint(e);
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!drawing) return;
    e.preventDefault();
    const pt = getPoint(e);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  });

  function endDraw() {
    drawing = false;
  }
  canvas.addEventListener('pointerup', endDraw);
  canvas.addEventListener('pointercancel', endDraw);

  document.getElementById('clearSignature').addEventListener('click', () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    hasDrawnSignature = false;
  });

  // ---- DYNAMIC VEHICLE SUB-CARDS ----
  function renderVehicleBlocks() {
    const count = Math.max(0, Math.min(20, parseInt(amountInput.value, 10) || 0));
    const prev = Array.from(container.querySelectorAll('.vehicle-subcard')).map((c) => ({
      num: c.querySelector('.sub-num')?.value || '',
      vehicleType: c.querySelector('.sub-generic-type')?.value || '',
      rentalType: c.querySelector('.sub-type')?.value || 'שעתי',
      remarks: c.querySelector('.sub-remarks')?.value || ''
    }));
    container.innerHTML = '';

    for (let i = 0; i < count; i++) {
      const p = prev[i] || { num: '', vehicleType: '', rentalType: 'שעתי', remarks: '' };
      const genericOptionsHtml = (window.GENERIC_0000_OPTIONS || [])
        .map((opt) => `<option value="${escapeHtml(opt.value)}" ${p.vehicleType === opt.value ? 'selected' : ''}>${escapeHtml(opt.label)}</option>`)
        .join('');
      const fs = document.createElement('fieldset');
      fs.className = 'vehicle-subcard';
      fs.innerHTML = `
        <legend>${i + 1}.</legend>
        <div class="vehicle-subcard-grid">
          <div class="field-group" style="margin-bottom:0">
            <label class="field-label">מספר כלי</label>
            <input type="text" class="input_area sub-num" list="sigVehiclesDatalist" value="${escapeHtml(p.num)}" placeholder="בחר או הקלד מספר כלי ">
            <div class="replaceable-text"></div>
            <select class="select_area sub-generic-type sub-generic-type-inline" style="display:none;" aria-label="בחירת סוג כלי">
              <option value="">בחר סוג כלי...</option>
              ${genericOptionsHtml}
            </select>
          </div>
          <div class="field-group" style="margin-bottom:0">
            <label class="field-label">סוג השכרה</label>
            <select class="select_area sub-type">
              <option value="שעתי" ${p.rentalType === 'שעתי' ? 'selected' : ''}>שעתי</option>
              <option value="יומי" ${p.rentalType === 'יומי' ? 'selected' : ''}>יומי</option>
              <option value="חודשי" ${p.rentalType === 'חודשי' ? 'selected' : ''}>חודשי</option>
            </select>
          </div>
          <div class="field-group" style="margin-bottom:0">
            <label class="field-label">הערות כלי</label>
            <input type="text" class="input_area sub-remarks" value="${escapeHtml(p.remarks)}">
          </div>
        </div>
      `;
      const numEl = fs.querySelector('.sub-num');
      const genericSel = fs.querySelector('.sub-generic-type');
      const infoEl = fs.querySelector('.replaceable-text');
      const updateInfo = () => {
        const rawVal = numEl.value.trim();
        const val = rawVal.toLowerCase();
        if (isGenericPlateNum(rawVal)) {
          infoEl.style.display = 'none';
          genericSel.style.display = 'block';
          return;
        }
        genericSel.style.display = 'none';
        infoEl.style.display = 'block';
        if (!val) {
          infoEl.textContent = '';
          infoEl.className = 'replaceable-text';
          return;
        }
        const match = vehiclesList.find((v) => v.num.toLowerCase() === val);
        if (match) {
          const isAvail = match.limited === 0 || Boolean(match.available);
          infoEl.textContent = `${match.name} (${match.type || 'כלי'})${isAvail ? '' : ' — עסוק'}`;
          infoEl.className = 'replaceable-text' + (isAvail ? '' : ' warn');
        } else {
          infoEl.textContent = 'מספר כלי כללי';
          infoEl.className = 'replaceable-text warn';
        }
      };
      numEl.addEventListener('input', updateInfo);
      updateInfo();
      container.appendChild(fs);
    }
  }

  amountInput.addEventListener('input', renderVehicleBlocks);
  renderVehicleBlocks();

  // ---- SUBMIT FORM ----
  document.getElementById('signatureForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    tzTouched = true;
    phoneTouched = true;
    const tzRes = checkTzField(true);
    const phoneRes = checkPhoneField(true);

    if (!tzRes.ok) {
      await Swal.fire({
        icon: 'warning',
        title: 'שגיאה במספר הזהות',
        text: tzRes.error,
        confirmButtonText: 'תיקון'
      });
      tzInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
      tzInput.focus();
      return;
    }

    if (!phoneRes.ok) {
      await Swal.fire({
        icon: 'warning',
        title: 'שגיאה במספר הטלפון',
        text: phoneRes.error,
        confirmButtonText: 'תיקון'
      });
      phoneInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
      phoneInput.focus();
      return;
    }

    if (!hasDrawnSignature) {
      return Swal.fire({
        icon: 'warning',
        title: 'חסרה חתימה',
        text: 'יש לחתום על המסך לפני שליחת הטופס.',
        confirmButtonText: 'אישור'
      });
    }

    const vehicles = Array.from(container.querySelectorAll('.vehicle-subcard'))
      .map((c) => ({
        num: c.querySelector('.sub-num').value.trim(),
        vehicleType: c.querySelector('.sub-generic-type')?.value || '',
        rentalType: c.querySelector('.sub-type').value,
        remarks: c.querySelector('.sub-remarks').value.trim()
      }))
      .filter((v) => v.num !== '');

    const payload = {
      tz: tzRes.value,
      isPassport: Boolean(isPassportCb && isPassportCb.checked),
      firstName: fnameInput.value.trim(),
      lastName: lnameInput.value.trim(),
      phone: phoneRes.value,
      agreed: document.getElementById('agreeWaiver').checked,
      signatureDataUrl: canvas.toDataURL('image/png'),
      idPhotoDataUrl,
      remarks: document.getElementById('remarks').value.trim(),
      paid: document.getElementById('paid').value,
      vehicles
    };

    try {
      const res = await apiFetch('/api/public/signature-submit', {
        method: 'POST',
        body: payload
      });

      const reportUrl = res.orderId
        ? `/reportPdf.php?orderId=${res.orderId}`
        : `/reportPdf.php?clientId=${res.clientId}`;

      const result = await Swal.fire({
        icon: 'success',
        title: 'הטופס נשלח בהצלחה!',
        text: res.orderId ? `נוצרה הזמנה מספר #${res.orderId} והחתימה נשמרה.` : 'פרטי הלקוח והחתימה נשמרו בהצלחה.',
        showCancelButton: true,
        confirmButtonColor: '#00b300',
        confirmButtonText: 'צפה / הורד טופס חתום',
        cancelButtonText: 'טופס חדש'
      });

      if (result.isConfirmed) {
        window.open(reportUrl, '_blank');
      }

      // Reset form for next customer
      document.getElementById('signatureForm').reset();
      resetValidationStates();
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      hasDrawnSignature = false;
      idPhotoDataUrl = '';
      if (cameraInput) cameraInput.value = '';
      uploadInput.value = '';
      setIdPhotoUiState('default');
      amountInput.value = '1';
      renderVehicleBlocks();
      initData();
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'שגיאה בשליחת הטופס',
        text: err.message,
        confirmButtonText: 'סגור'
      });
    }
  });

  initData();
})();
