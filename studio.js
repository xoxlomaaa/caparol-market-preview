export function mountStudio(studio, { onApply, showFinishes = true, copyText } = {}) {
  const effects = {matte:'Матовая', gloss:'Глянец', stone:'Камень', metal:'Металлик'};
  // Координаты стен и центры светильников в парных кадрах 1536 × 1024.
  const rooms = {
    living: {
      files:'studio', lamp:[1190,508], focus:64, light:.755,
      wall:new Path2D(`M0 0H1536V656H1465V628C1485 617 1486 591 1462 587L1460 584L1461 577H1419L1420 584L1418 587Q1389 595 1406 625L1390 623H1284V641L1270 642V656H1224L1217 551H1284Q1288 551 1288 540C1290 490 1253 458 1194 458C1134 458 1093 497 1100 548Q1101 552 1107 551H1170L1163 656H1078V848H1009C1019 800 1025 681 1010 649Q997 594 915 587L890 583Q900 556 889 555Q864 551 797 562Q781 558 761 560L686 545Q672 542 669 553L661 576L528 578Q428 577 409 588Q395 575 208 583Q164 580 0 586Z`)
    },
    bedroom: {
      files:'studio-bedroom', lamp:[1261,532], focus:75, light:.755,
      wall:new Path2D(`M0 0H1536V783H1312L1234 703H1502V624L1462 613V607L1437 599H1327V612H1287V580H1276
        C1332 561 1320 486 1262 485C1205 485 1186 557 1247 580H1236V612H1159V644L1135 635
        L1134 504Q1135 450 1081 450L123 450C72 450 53 459 53 510V694L0 747Z`)
    },
    kitchen: {
      files:'studio-kitchen', lamp:[127,521], focus:14, light:.755,
      wall:new Path2D(`M0 0H1536V614H1459L1457 555Q1456 542 1445 539L1443 487Q1443 469 1424 469
        C1394 469 1391 462 1400 428C1403 405 1365 407 1374 433Q1384 465 1368 468
        C1312 474 1300 480 1302 501L1305 594Q1278 587 1273 614L1254 614L1096 614V603
        Q1068 600 1040 603V615H995Q1000 603 1001 589Q962 587 924 589Q926 604 934 615
        H640V607H637V578H632V606H608V584H602L602 521
        C602 478 592 443 574 443C555 443 546 480 547 516V543L559 544V514
        C559 484 566 456 574 456C582 456 590 483 590 516L591 584H586V615H156
        L141 561L213 558L149 484H104L39 560L114 561L100 615H0Z`)
    },
    kids: {
      files:'studio-kids', lamp:[231,518], focus:50, light:.75,
      wall:new Path2D(`M0 0H1536V780H1519L1518 659Q1516 556 1489 549L1455 539Q1485 484 1465 488
        Q1367 507 1302 489Q1286 483 1268 535H1241Q1250 525 1253 509
        C1283 498 1266 452 1236 469Q1209 454 1185 466C1167 440 1133 480 1160 498Q1157 522 1170 535
        H536L511 550Q489 559 489 687V780H474V592H438C435 490 296 490 291 592H258V567H248
        C304 546 292 465 231 464C170 463 155 544 212 567H205V592H165L145 480L131 481L130 468L116 469
        L115 455H101V440H84V437H79V433H32V458H22L23 596L0 601Z`)
    }
  };
  const icons = {
    copy:'<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 5V4a1 1 0 0 0-1-1H5a2 2 0 0 0-2 2v10a1 1 0 0 0 1 1h1"/>',
    tick:'<path d="m5 12 4.3 4.3L19 6.6"/>'
  };
  const icon = key => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${icons[key]}</svg>`;

  const find = selector => studio.querySelector(selector);
  let previewShade;
  const currentShade = () => {
    const shade = find('[name=shade]:checked');
    return previewShade || { name: shade.value, rgb: shade.dataset.rgb };
  };
  const apply = find('[data-studio-apply]');
  const quote = find('.studio-quote');
  if (onApply) {
    quote.hidden = true;
    apply.hidden = false;
    apply.addEventListener('click', () => onApply(currentShade()));
  } else {
    const tintRequest = document.getElementById('tint-request');
    const tintShade = tintRequest.querySelector('[data-tint-shade]');
    const tintTexture = tintRequest.querySelector('[data-tint-texture]');
    const tintProduct = tintRequest.querySelector('#tint-product');
    const tintMail = tintRequest.querySelector('[data-tint-mail]');
    const tintDraft = tintRequest.querySelector('.tint-request__draft');
    const tintStatus = tintRequest.querySelector('[role=status]');
    const tintMailAddress = tintMail.getAttribute('href');
    const tintRecipient = tintMailAddress.slice('mailto:'.length);

    function updateTintDraft() {
      const lines = [
        'Здравствуйте! Подскажите, пожалуйста, стоимость колеровки.',
        '',
        'Оттенок: Caparol ' + tintShade.textContent,
        'Фактура: ' + tintTexture.textContent
      ];
      const product = tintProduct.value.trim();
      if (product) lines.push('Краска и объём: ' + product);
      const body = lines.join('\r\n');
      const subject = encodeURIComponent('Запрос стоимости колеровки');
      tintDraft.value = body;
      tintMail.href = tintMailAddress + '?subject=' + subject + '&body=' + encodeURIComponent(body);
    }

    find('.studio-quote').addEventListener('click', () => {
      const shade = find('[name=shade]:checked');
      tintShade.textContent = shade.value;
      tintTexture.textContent = effects[find('[name=texture]:checked').value];
      tintRequest.style.setProperty('--tint-color', shade.dataset.rgb);
      tintDraft.hidden = true;
      tintStatus.textContent = 'Письмо откроется в почтовом приложении.';
      updateTintDraft();
    });
    tintProduct.addEventListener('input', updateTintDraft);
    tintRequest.querySelector('[data-tint-copy]').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(tintDraft.value);
        tintStatus.textContent = 'Заявка скопирована. Адрес магазина — ' + tintRecipient + '.';
      } catch {
        tintDraft.hidden = false;
        tintDraft.focus();
        tintDraft.select();
        tintStatus.textContent = 'Текст выделен для копирования. Адрес магазина — ' + tintRecipient + '.';
      }
    });
  }
  find('.finishes').hidden = !showFinishes;

  const scene = find('.studio-scene');
  const initialImage = scene.querySelector('img');
  const [base, fade] = scene.querySelectorAll('canvas');
  const W = base.width, H = base.height;
  const colorName = find('[data-color-name]');
  const sceneError = find('.studio-error');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let renderedRoom = rooms.living;

  const cache = new Map();
  function photo(name) {
    if (!cache.has(name)) {
      const img = new Image();
      img.src = 'assets/' + name + '.webp';
      cache.set(name, img.decode().then(()=>img).catch(error=>{
        cache.delete(name);
        throw error;
      }));
    }
    return cache.get(name);
  }
  // Непрерывная карта пигмента без повторения фрагментов фотографии.
  // Генерируем один раз в координатах стены, чтобы зерно не прыгало при перекраске.
  function metalGrain() {
    const layer=document.createElement('canvas');
    layer.width=W;
    layer.height=H;
    const target=layer.getContext('2d');
    const sample=document.createElement('canvas');
    const brush=sample.getContext('2d');
    let seed=873;
    function noise() {
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      return seed/4294967296;
    }
    function coat(size,opacity,flakes=false) {
      sample.width=Math.round(W/size);
      sample.height=Math.round(H/size);
      const pixels=brush.createImageData(sample.width,sample.height);
      const data=pixels.data;
      for(let i=0;i<data.length;i+=4) {
        const n=noise();
        const value=flakes ? (n>.92 ? 255 : 26+174*n) : 255*n;
        data[i]=data[i+1]=data[i+2]=value;
        data[i+3]=255;
      }
      brush.putImageData(pixels,0,0);
      target.globalAlpha=opacity;
      target.drawImage(sample,0,0,W,H);
    }
    coat(66,1);
    coat(22,.58);
    coat(5,.49);
    coat(1.85,.67,true);
    coat(1,.28,true);
    // Выделяем светлые частицы до уменьшения карты для миниатюр.
    sample.width=W;
    sample.height=H;
    brush.filter='brightness(.69) contrast(6)';
    brush.drawImage(layer,0,0);
    return {grain:layer,sparkle:sample};
  }

  // Оставляем в бликах цвет и интенсивность света из кадра комнаты.
  const lightBuffers=new Map();
  function litParticles(ctx,image,sparkle) {
    const {width,height}=ctx.canvas;
    if(!lightBuffers.has(width)) {
      const buffer=document.createElement('canvas');
      buffer.width=width;
      buffer.height=height;
      lightBuffers.set(width,buffer.getContext('2d'));
    }
    const gleam=lightBuffers.get(width);
    gleam.globalCompositeOperation='copy';
    gleam.imageSmoothingQuality='high';
    gleam.drawImage(sparkle,0,0,width,height);
    gleam.globalCompositeOperation='multiply';
    gleam.drawImage(image,0,0,width,height);
    ctx.globalCompositeOperation='screen';
    ctx.globalAlpha=.21;
    ctx.drawImage(gleam.canvas,0,0,W,H);
  }

  // Рассеянный отблеск пигмента следует освещению комнаты.
  function metallicLight(ctx,profile,image,night) {
    ctx.save();
    ctx.globalCompositeOperation='screen';
    ctx.globalAlpha=night ? .2 : .22;
    ctx.filter='grayscale(1) contrast(2.4) brightness(.8)';
    ctx.drawImage(image,0,0,W,H);
    ctx.filter='none';
    ctx.globalAlpha=1;
    const [x,y]=profile.lamp;
    const cx=night ? x : profile===rooms.kitchen ? W*.81 : W*.21;
    const cy=night ? y : H*.28;
    const glow=ctx.createRadialGradient(cx,cy,0,cx,cy,night?535:840);
    glow.addColorStop(0,night?'#ffd397ab':'#fff4dd45');
    glow.addColorStop(.42,night?'#ffa95935':'#fff3dc22');
    glow.addColorStop(1,'#ffe9c900');
    ctx.fillStyle=glow;
    ctx.fillRect(0,0,W,H);
    ctx.restore();
  }
  function reflection(ctx,profile,night) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    if (night) {
      const [x,y]=profile.lamp;
      const halo = ctx.createRadialGradient(x,y,30,x,y,310);
      halo.addColorStop(0,'#ffc578bd');
      halo.addColorStop(.36,'#ffa76349');
      halo.addColorStop(1,'#f9802600');
      ctx.fillStyle=halo;
      ctx.fillRect(0,0,W,H);
    } else {
      if (profile===rooms.kitchen) {
        ctx.translate(W,0);
        ctx.scale(-1,1);
      }
      // Отражение светлого проёма в полированной поверхности.
      const gleam=ctx.createLinearGradient(15,0,940,80);
      for(const [position,alpha] of [[0,.15],[.23,.025],[.5,.25],[.53,.13],[.6,.19],[.9,0]]) {
        gleam.addColorStop(position,'rgba(255,245,225,'+alpha+')');
      }
      ctx.fillStyle=gleam;
      ctx.fillRect(0,0,W,H);
      ctx.filter='blur('+(10*ctx.canvas.width/W)+'px)';
      ctx.fillStyle='rgba(255,247,231,.18)';
      ctx.fill(new Path2D('M72 0H145L150 255L89 228Z M158 0H270L270 309L166 264Z M171 327L267 366L270 630H179Z'));
    }
    ctx.restore();
  }
  // Один способ отрисовки для большой фотографии и четырёх миниатюр.
  function draw(ctx, profile, image, {rgb, effect, night}, texture) {
    ctx.save();
    ctx.scale(ctx.canvas.width/W,ctx.canvas.height/H);
    ctx.drawImage(image,0,0,W,H);
    ctx.clip(profile.wall);
    ctx.fillStyle=rgb;
    ctx.fillRect(0,0,W,H);
    if(effect==='stone') {
      ctx.globalCompositeOperation='hard-light';
      ctx.globalAlpha=surfaces[effect].strength;
      ctx.imageSmoothingQuality='high';
      ctx.drawImage(texture,0,0,W,H);
    }
    ctx.globalAlpha=1;
    ctx.globalCompositeOperation='hard-light';
    ctx.filter='brightness('+(night ? .76 : profile.light)+')';
    ctx.drawImage(image,0,0,W,H);
    ctx.filter='none';
    if(effect==='gloss') reflection(ctx,profile,night);
    if(effect==='metal') {
      metallicLight(ctx,profile,image,night);
      ctx.globalCompositeOperation='overlay';
      ctx.globalAlpha=night ? .36 : .34;
      ctx.imageSmoothingQuality='high';
      ctx.drawImage(texture.grain,0,0,W,H);
      litParticles(ctx,image,texture.sparkle);
    }
    ctx.restore();
  }

  const previews=Array.from(studio.querySelectorAll('.room-options label'), label=>({
    profile:rooms[label.querySelector('input').value],
    initial:label.querySelector('img'),
    canvas:label.querySelector('canvas')
  }));
  // Стартовые миниатюры уже содержат выбранный по умолчанию цвет, свет и фактуру.
  let lastSamples=find('[name=lighting][checked]').value + find('[name=texture][checked]').value + find('[name=shade][checked]').dataset.rgb;
  async function updateSamples(settings,texture) {
    const key=settings.light+settings.effect+settings.rgb;
    if(key===lastSamples) return;
    lastSamples=key;
    const images=await Promise.allSettled(previews.map(({profile})=>photo(profile.files+'-'+settings.light+'-thumb')));
    for (const [index, {profile,initial,canvas}] of previews.entries()) {
      await new Promise(requestAnimationFrame);
      if(key!==lastSamples) return;
      const image=images[index];
      if(image.status==='fulfilled') {
        draw(canvas.getContext('2d',{alpha:false}),profile,image.value,settings,texture);
        initial.hidden=true;
        canvas.setAttribute('aria-hidden','true');
        canvas.hidden=false;
      }
    }
    if(images.some(image=>image.status==='rejected')) lastSamples='';
  }
  let version=0;
  // Ширина целого образца в координатах интерьера, до масштабирования экрана.
  const surfaces = {
    metal: {generate:metalGrain},
    stone: {file:'grain-3', width:550, strength:.66, filter:'grayscale(1) brightness(.86) contrast(1.23)', crop:[0,0,1,1]}
  };
  const reliefs = new Map();
  function wallRelief(effect) {
    if (!reliefs.has(effect)) {
      const surface=surfaces[effect];
      const result=surface.generate ? Promise.resolve().then(surface.generate) :
        photo(surface.file).then(img=>composeRelief(img,surface));
      reliefs.set(effect,result);
      result.catch(()=>reliefs.delete(effect));
    }
    return reliefs.get(effect);
  }

  function composeRelief(img,{width,filter,crop}) {
    const layer=document.createElement('canvas');
    layer.width=W;
    layer.height=H;
    const target=layer.getContext('2d');
    const [left,top,span,rows]=crop;
    const scale=img.naturalWidth/width;
    const tile=document.createElement('canvas');
    const w=tile.width=Math.round(width*span*.72);
    const h=tile.height=Math.round(img.naturalHeight*rows/scale*.72);
    const brush=tile.getContext('2d');
    const overlap=Math.round(h*.24);
    const edges=[[overlap,0],[0,overlap]].map(([x,y])=>{
      const mask=brush.createLinearGradient(0,0,x,y);
      mask.addColorStop(0,'transparent');
      mask.addColorStop(1,'black');
      return mask;
    });
    // Смещаем вырезки и растушёвываем стыки. Рисунок неподвижен при смене цвета и света.
    let seed=43;
    function offset() {
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      return seed/4294967296;
    }
    for(let y=0;y<H;y+=h-overlap) {
      for(let x=0;x<W;x+=w-overlap) {
        const sx=img.naturalWidth*left+(img.naturalWidth*span-w*scale)*offset();
        const sy=img.naturalHeight*top+(img.naturalHeight*rows-h*scale)*offset();
        brush.globalCompositeOperation='copy';
        brush.drawImage(img,sx,sy,w*scale,h*scale,0,0,w,h);
        brush.globalCompositeOperation='destination-in';
        if(x) { brush.fillStyle=edges[0]; brush.fillRect(0,0,w,h); }
        if(y) { brush.fillStyle=edges[1]; brush.fillRect(0,0,w,h); }
        target.drawImage(tile,x,y);
      }
    }
    target.filter=filter;
    target.drawImage(layer,0,0);
    return layer;
  }
  async function paint() {
    const token=++version;
    const colorInput=find('[name=shade]:checked');
    const color=currentShade();
    const textureChoice=find('[name=texture]:checked');
    const lightChoice=find('[name=lighting]:checked');
    const roomChoice=find('[name=room]:checked');
    const profile=rooms[roomChoice.value];
    const effect=textureChoice.value, light=lightChoice.value;
    const settings={effect,light,night:light==='night',rgb:color.rgb};
    if (colorName.textContent!==color.name) {
      colorName.textContent=color.name;
      studio.style.setProperty('--tone',settings.rgb);
    }
    if (!sceneError.hidden) sceneError.hidden=true;
    const bakedShade = colorInput.defaultChecked && color.name === colorInput.value && color.rgb === colorInput.dataset.rgb;
    if (base.hidden && roomChoice.defaultChecked && bakedShade && lightChoice.defaultChecked && textureChoice.defaultChecked) {
      if (scene.getAttribute('aria-busy')==='true') scene.setAttribute('aria-busy','false');
      return;
    }
    const texture=surfaces[effect] && wallRelief(effect);
    const image=photo(profile.files+'-'+light);
    scene.setAttribute('aria-busy','true');
    try {
      const [room,map]=await Promise.all([image,texture]);
      if(token!==version) return;
      const previous=base.hidden ? initialImage : base;
      const crossfade=profile===renderedRoom && (!base.hidden || initialImage.naturalWidth) && !reducedMotion.matches;
      fade.getAnimations().forEach(animation=>animation.cancel());
      if(crossfade) {
        fade.getContext('2d',{alpha:false}).drawImage(previous,0,0,W,H);
        fade.style.objectPosition=previous.style.objectPosition;
      }
      base.style.objectPosition=profile.focus+'% center';
      draw(base.getContext('2d',{alpha:false}),profile,room,settings,map);
      initialImage.hidden=true;
      base.hidden=false;
      renderedRoom=profile;
      updateSamples(settings,map);
      scene.setAttribute('aria-label',`${roomChoice.dataset.roomName}. Цвет стены ${color.name}. ${effects[effect]}. ${settings.night?'Свет лампы 3000 К':'Дневной свет'}`);
      if(crossfade)
        fade.animate([{opacity:1},{opacity:0}],{duration:360,easing:'ease-out'});
    } catch {
      if(token===version) sceneError.hidden=false;
    } finally {
      if(token===version) scene.setAttribute('aria-busy','false');
    }
  }
  sceneError.querySelector('button').addEventListener('click',paint);
  studio.addEventListener('change',paint);
  window.addEventListener('pageshow',paint);
  if (!onApply) document.addEventListener('click',event=>{
    const link=event.target.closest('[data-texture-link]');
    if(!link) return;
    const id=link.dataset.textureLink;
    if(!Object.hasOwn(effects,id)) return;
    find('[name=texture][value="'+id+'"]').checked=true;
    paint();
  });
  const zoom=find('.studio-zoom');
  zoom.addEventListener('click',()=>{
    const active=scene.classList.toggle('close-up');
    zoom.setAttribute('aria-pressed',active);
    zoom.title=active?'Показать комнату целиком':'Рассмотреть стену вблизи';
    zoom.setAttribute('aria-label',zoom.title);
  });
  let timer;
  const copy=find('.studio-copy');
  const copyStatus=find('.studio-name [role=status]');
  if (copyText) {
    copy.title='Скопировать оттенок и базу';
    copy.setAttribute('aria-label',copy.title);
  }
  copy.addEventListener('click',async()=>{
    try {
      await navigator.clipboard.writeText(copyText ? copyText(currentShade()) : 'Caparol '+colorName.textContent);
      copy.innerHTML=icon('tick');
      copyStatus.textContent=copyText ? 'Оттенок и база скопированы' : 'Название скопировано';
      clearTimeout(timer);
      timer=setTimeout(()=>{copy.innerHTML=icon('copy');copyStatus.textContent=''},1700);
    } catch {
      window.getSelection()?.selectAllChildren(copyText ? colorName.parentElement : colorName);
      copyStatus.textContent=copyText ? 'Оттенок и база выделены для копирования' : 'Название выделено для копирования';
    }
  });
  return function setPreviewShade(shade) {
    previewShade = shade;
    paint();
  };
}

const homeStudio = document.querySelector('main > [data-studio]');
if (homeStudio) mountStudio(homeStudio);
