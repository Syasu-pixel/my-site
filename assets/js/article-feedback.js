(() => {
  const englishFeedbackPaths = new Set([
    '/en/articles/din-rail-basic.html',
    '/en/articles/power-signal-wiring-separation-basic.html',
    '/en/articles/terminal-block-basic.html',
    '/en/articles/wire-number-marker-basic.html',
    '/en/articles/wiring-duct-basic.html',
    '/en/articles/analog-output-basic.html',
    '/en/articles/float-switch-basic.html',
    '/en/articles/flow-switch-basic.html',
    '/en/articles/pressure-switch-vs-gauge-basic.html',
    '/en/articles/temperature-sensor-basic.html',
    '/en/articles/air-regulator-basic.html',
    '/en/articles/air-tube-fitting-basic.html',
    '/en/articles/pneumatic-silencer-basic.html',
    '/en/articles/solenoid-valve-manual-override-basic.html',
    '/en/articles/vacuum-switch-basic.html',
    '/en/articles/air-cylinder-basic.html',
    '/en/articles/air-filter-regulator-lubricator-basic.html',
    '/en/articles/air-valve-basic.html',
    '/en/articles/speed-controller-basic.html',
    '/en/articles/vacuum-ejector-basic.html',
    '/en/articles/circuit-protector-basic.html',
    '/en/articles/control-transformer-basic.html',
    '/en/articles/current-transformer-basic.html',
    '/en/articles/earth-leakage-breaker-basic.html',
    '/en/articles/no-fuse-breaker-basic.html',
    '/en/articles/control-panel-cooling-fan-basic.html',
    '/en/articles/encoder-basic.html',
    '/en/articles/interlock-basic.html',
    '/en/articles/pressure-switch-basic.html',
    '/en/articles/star-delta-start-basic.html',
    '/en/articles/forward-reverse-circuit-basic.html',
    '/en/articles/gxw3-timer-ton-toff-retentive.html',
    '/en/articles/pressure-gauge-basic.html',
    '/en/articles/reed-switch-basic.html',
    '/en/articles/signal-tower-light-basic.html',
    '/en/articles/pilot-lamp-basic.html',
    '/en/articles/push-button-switch-basic.html',
    '/en/articles/selector-switch-basic.html',
    '/en/articles/self-hold-circuit.html',
    '/en/articles/terminal-block-jumper-basic.html',
    '/en/articles/electromagnetic-contactor-vs-switch.html',
    '/en/articles/relay-basic.html',
    '/en/articles/relay-socket-basic.html',
    '/en/articles/thermal-relay-basic.html',
    '/en/articles/timer-relay-basic.html',
    '/en/articles/analog-input-basic.html',
    '/en/articles/dc24v-power-supply-basic.html',
    '/en/articles/limit-switch-basic.html',
    '/en/articles/limit-switch-troubleshooting-basic.html',
    '/en/articles/no-nc-basic.html',
    '/en/articles/input-output-basic.html',
    '/en/articles/npn-pnp-basic.html',
    '/en/articles/photoelectric-sensor-basic.html',
    '/en/articles/plc-input-troubleshooting-basic.html',
    '/en/articles/proximity-sensor-basic.html',
    '/en/articles/a-contact-b-contact-basic.html',
    '/en/articles/air-breaker-basic.html',
    '/en/articles/alarm-hold-circuit-basic.html',
    '/en/articles/alternate-operation-circuit-basic.html',
    '/en/articles/area-sensor-basic.html',
    '/en/articles/buzzer-circuit-basic.html',
    '/en/articles/control-panel-grounding-basic.html',
    '/en/articles/control-panel-label-basic.html',
    '/en/articles/control-panel-light-basic.html',
    '/en/articles/control-panel-outlet-basic.html',
    '/en/articles/control-panel-wire-color-basic.html',
    '/en/articles/counter-circuit-basic.html',
    '/en/articles/dc-motor-control-basic.html',
    '/en/articles/dc24v-power-troubleshooting-basic.html',
    '/en/articles/delayed-start-circuit-basic.html',
    '/en/articles/emergency-stop-switch-basic.html',
    '/en/articles/flicker-circuit-basic.html',
    '/en/articles/fuse-holder-basic.html',
    '/en/articles/got-touch-panel-basic.html',
    '/en/articles/gxw3-add-sub-instruction-basic.html',
    '/en/articles/gxw3-comparison-instruction-basic.html',
    '/en/articles/gxw3-counter-up-down-reset.html',
    '/en/articles/gxw3-mov-instruction-basic.html',
    '/en/articles/gxw3-mul-div-instruction-basic.html',
    '/en/articles/gxw3-one-shot-rise-fall-detection.html',
    '/en/articles/gxw3-out-set-rst-coil-usage.html',
    '/en/articles/home-return-circuit-basic.html',
    '/en/articles/iai-robocylinder-basic.html',
    '/en/articles/inverter-basic.html',
    '/en/articles/jog-operation-circuit-basic.html',
    '/en/articles/ladder-reading.html',
    '/en/articles/lamp-indicator-circuit-basic.html',
    '/en/articles/light-curtain-basic.html',
    '/en/articles/load-cell-basic.html',
    '/en/articles/magnetic-switch-basic.html',
    '/en/articles/manual-auto-selector-circuit-basic.html',
    '/en/articles/motor-breaker-basic.html',
    '/en/articles/noise-filter-basic.html',
    '/en/articles/one-shot-circuit-basic.html',
    '/en/articles/panel-heater-basic.html',
    '/en/articles/plc-basic.html',
    '/en/articles/plc-io-unit-basic.html',
    '/en/articles/reset-circuit-basic.html',
    '/en/articles/safety-door-switch-interlock-basic.html',
    '/en/articles/safety-relay-control-basic.html',
    '/en/articles/sensor-basic.html',
    '/en/articles/servo-motor-basic.html',
    '/en/articles/shielded-cable-basic.html',
    '/en/articles/solenoid-valve-troubleshooting-basic.html',
    '/en/articles/ssr-basic.html',
    '/en/articles/start-stop-circuit-basic.html',
    '/en/articles/sto-basic.html',
    '/en/articles/surge-protection-basic.html',
    '/en/articles/timer-circuit-basic.html',
    '/en/articles/upper-lower-limit-circuit-basic.html',
    '/en/articles/while-pressed-circuit-basic.html'
  ]);
  const path = location.pathname.replace(/\/+$/, '');
  const columnFeedback = Object.freeze({"/columns/bird-on-power-line.html":"column-bird-on-power-line","/columns/electricity-from-power-plant.html":"column-electricity-from-power-plant","/columns/japan-50hz-60hz-history.html":"column-japan-50hz-60hz-history","/columns/phone-charger-ac-dc.html":"column-phone-charger-ac-dc","/columns/power-outage-at-home.html":"column-power-outage-at-home","/columns/watt-and-kwh.html":"column-watt-and-kwh","/columns/why-bundled-extension-cord-heats.html":"column-why-bundled-extension-cord-heats","/columns/why-doorknob-static-in-winter.html":"column-why-doorknob-static-in-winter","/columns/why-led-bulbs-use-fewer-watts.html":"column-why-led-bulbs-use-fewer-watts","/columns/why-outlet-slots-differ.html":"column-why-outlet-slots-differ","/columns/why-washing-machine-needs-earth.html":"column-why-washing-machine-needs-earth","/columns/why-a-tv-uses-standby-power.html":"column-why-a-tv-uses-standby-power","/columns/why-ih-heats-the-pan.html":"column-why-ih-heats-the-pan","/columns/why-transit-ic-cards-need-no-battery.html":"column-why-transit-ic-cards-need-no-battery","/columns/why-two-dry-cells-make-three-volts.html":"column-why-two-dry-cells-make-three-volts","/columns/why-usb-c-charging-speeds-differ.html":"column-why-usb-c-charging-speeds-differ","/columns/why-electric-kettle-stops-boiling.html":"column-why-electric-kettle-stops-boiling","/columns/why-infrared-remotes-need-aiming.html":"column-why-infrared-remotes-need-aiming","/columns/why-microwave-door-has-mesh.html":"column-why-microwave-door-has-mesh","/columns/why-refrigerator-sides-are-warm.html":"column-why-refrigerator-sides-are-warm","/columns/why-staircase-lights-switch-from-either-end.html":"column-why-staircase-lights-switch-from-either-end","/columns/bicycle-dynamo-light.html":"column-bicycle-dynamo-light","/columns/indoor-solar-calculator.html":"column-indoor-solar-calculator","/columns/optical-mouse-tracking.html":"column-optical-mouse-tracking","/columns/quartz-clock-ticking.html":"column-quartz-clock-ticking","/columns/speaker-voice-coil.html":"column-speaker-voice-coil","/columns/why-digital-kitchen-scale-knows-weight.html":"column-why-digital-kitchen-scale-knows-weight","/columns/why-electric-toothbrush-bristles-move.html":"column-why-electric-toothbrush-bristles-move","/columns/why-hair-dryer-makes-warm-air.html":"column-why-hair-dryer-makes-warm-air","/columns/why-motion-sensor-light-turns-on.html":"column-why-motion-sensor-light-turns-on","/columns/why-wifi-weakens-through-walls.html":"column-why-wifi-weakens-through-walls","/columns/how-heat-pumps-warm-a-room-in-winter.html":"column-how-heat-pumps-warm-a-room-in-winter","/columns/how-radio-clocks-set-the-time.html":"column-how-radio-clocks-set-the-time","/columns/why-a-fan-swings-side-to-side.html":"column-why-a-fan-swings-side-to-side","/columns/why-noise-cancelling-headphones-get-quiet.html":"column-why-noise-cancelling-headphones-get-quiet","/columns/why-phone-screens-miss-gloved-fingers.html":"column-why-phone-screens-miss-gloved-fingers","/columns/where-dehumidifier-water-comes-from.html":"column-where-dehumidifier-water-comes-from","/columns/why-evaporative-humidifiers-have-no-mist.html":"column-why-evaporative-humidifiers-have-no-mist","/columns/why-gym-photos-vary-in-brightness.html":"column-why-gym-photos-vary-in-brightness","/columns/why-polarized-glasses-darken-lcd-screens.html":"column-why-polarized-glasses-darken-lcd-screens","/columns/why-rice-cookers-rest-before-the-beep.html":"column-why-rice-cookers-rest-before-the-beep","/columns/how-a-record-needle-reads-music.html":"column-how-a-record-needle-reads-music","/columns/how-elevator-cars-get-power.html":"column-how-elevator-cars-get-power","/columns/how-thermal-receipts-print-without-ink.html":"column-how-thermal-receipts-print-without-ink","/columns/why-elevators-have-counterweights.html":"column-why-elevators-have-counterweights","/columns/why-washing-machines-refill-during-spin.html":"column-why-washing-machines-refill-during-spin","/columns/why-wireless-charging-stops-when-phones-shift.html":"column-why-wireless-charging-stops-when-phones-shift","/columns/how-a-piezo-printer-makes-a-droplet.html":"column-how-a-piezo-printer-makes-a-droplet","/columns/where-a-braking-trains-electricity-goes.html":"column-where-a-braking-trains-electricity-goes","/columns/why-automatic-doors-stay-open.html":"column-why-automatic-doors-stay-open","/columns/why-electronic-paper-keeps-an-image.html":"column-why-electronic-paper-keeps-an-image","/columns/why-image-stabilization-cannot-freeze-a-tram.html":"column-why-image-stabilization-cannot-freeze-a-tram","/columns/does-a-barcode-contain-the-price.html":"column-does-a-barcode-contain-the-price","/columns/how-an-electric-guitar-hears-a-string.html":"column-how-an-electric-guitar-hears-a-string","/columns/how-parking-sonar-measures-distance.html":"column-how-parking-sonar-measures-distance","/columns/how-wipers-notice-rain-on-glass.html":"column-how-wipers-notice-rain-on-glass","/columns/why-photocopied-paper-feels-warm.html":"column-why-photocopied-paper-feels-warm","/columns/how-e-bikes-know-when-to-assist.html":"column-how-e-bikes-know-when-to-assist","/columns/how-touchless-faucets-sense-hands.html":"column-how-touchless-faucets-sense-hands","/columns/why-gps-drifts-between-buildings.html":"column-why-gps-drifts-between-buildings","/columns/why-led-bulbs-may-not-dim-smoothly.html":"column-why-led-bulbs-may-not-dim-smoothly","/columns/why-paper-bag-vacuums-lose-suction.html":"column-why-paper-bag-vacuums-lose-suction","/columns/how-a-ups-keeps-devices-on.html":"column-how-a-ups-keeps-devices-on","/columns/how-smoke-alarms-see-smoke.html":"column-how-smoke-alarms-see-smoke","/columns/why-a-partial-shadow-changes-solar-output.html":"column-why-a-partial-shadow-changes-solar-output","/columns/why-car-windows-clear-differently.html":"column-why-car-windows-clear-differently","/columns/why-refrigerators-heat-to-defrost.html":"column-why-refrigerators-heat-to-defrost"});
  const column = Object.hasOwn(columnFeedback, path);
  const english = path.startsWith('/en/');
  const pathMatch = path.match(english
    ? /^\/en\/articles\/([a-z0-9][a-z0-9-]*)\.html$/i
    : /^\/articles\/([a-z0-9][a-z0-9-]*)(?:\.html)?$/i);
  if (!pathMatch && !column) return;
  if (column) {
    const canonicals = document.querySelectorAll('link[rel="canonical"]');
    if (location.origin !== 'https://denkicontrol.com' || document.documentElement.lang !== 'ja'
      || canonicals.length !== 1 || canonicals[0].getAttribute('href') !== 'https://denkicontrol.com' + path) return;
  }
  if (english && (!englishFeedbackPaths.has(path)
    || document.documentElement.lang !== 'en'
    || document.querySelector('link[rel="canonical"]')?.getAttribute('href') !== 'https://denkicontrol.com' + path)) return;

  const articleSlug = (column ? columnFeedback[path] : english ? 'en-' + pathMatch[1] : (document.body?.dataset?.articleSlug || pathMatch[1])).trim();
  if (!/^[a-z0-9][a-z0-9-]{0,119}$/i.test(articleSlug)) return;
  const message = english ? {
    locked: 'You have already voted. Thank you!',
    sending: 'Sending your feedback…',
    accepted: 'Thank you. Your vote was recorded.',
    failed: 'Could not send your vote. Please try again.'
  } : {
    locked: '投票済みです。ご協力ありがとうございます。',
    sending: '送信しています…',
    accepted: '回答ありがとうございます。投票済みです。',
    failed: '送信できませんでした。もう一度お試しください。'
  };

  const mainColumn = document.querySelector(column ? 'main#main > article' : '.main-column, .article-main, .main');
  if (!mainColumn) return;

  let section = document.getElementById('articleFeedbackCard');

  if (english && (!section || section.dataset.feedbackLanguage !== 'en')) return;
  if (column && (!section || section.dataset.feedbackLanguage !== 'ja' || section.dataset.feedbackKind !== 'column'
    || !mainColumn.contains(section))) return;

  if (!section) {
    const style = document.createElement('style');
    style.id = 'article-feedback-style';
    style.textContent = `
      .article-feedback-card{width:100%;padding:30px 34px;margin:0 0 20px;border:1px solid #cfe0f4;border-radius:28px;background:linear-gradient(180deg,#f8fbff,#fff);box-shadow:0 12px 30px rgba(15,23,42,.06);text-align:center}
      .article-feedback-card h2{margin:0 0 8px}
      .article-feedback-lead{margin:0 auto 18px!important;max-width:46rem;color:#64748b}
      .article-feedback-actions{display:flex;justify-content:center;gap:12px;flex-wrap:wrap}
      .article-feedback-button{min-width:190px;min-height:48px;padding:10px 18px;border:1px solid #cbd5e1;border-radius:16px;background:#fff;color:#334155;font-weight:900;cursor:pointer;box-shadow:0 6px 16px rgba(15,23,42,.04);transition:.15s ease}
      .article-feedback-button:hover,.article-feedback-button:focus-visible{transform:translateY(-1px);border-color:#93c5fd;box-shadow:0 10px 20px rgba(15,23,42,.08)}
      .article-feedback-button.is-selected{border-color:#60a5fa;background:#eff6ff;color:#1d4ed8}
      .article-feedback-button:disabled{cursor:default;opacity:.48;transform:none;box-shadow:none}
      .article-feedback-button.is-selected:disabled{opacity:.82}
      .article-feedback-status{min-height:26px;margin:14px 0 0!important;color:#475569;font-size:13px!important;font-weight:800}
      .article-feedback-note{margin:4px 0 0!important;color:#94a3b8;font-size:11px!important}
      @media(max-width:640px){.article-feedback-card{padding:24px 18px;border-radius:22px}.article-feedback-actions{display:grid;grid-template-columns:1fr}.article-feedback-button{width:100%;min-width:0}}
    `;
    document.head.appendChild(style);

    section = document.createElement('section');
    section.id = 'articleFeedbackCard';
    section.className = 'article-feedback-card';
    section.setAttribute('aria-labelledby', 'articleFeedbackTitle');
    section.innerHTML = `
      <h2 id="articleFeedbackTitle">この記事は役に立ちましたか？</h2>
      <p class="article-feedback-lead">今後の記事づくりの参考にします。どちらかを選ぶだけで回答できます。</p>
      <div class="article-feedback-actions" role="group" aria-label="記事の評価">
        <button class="article-feedback-button" type="button" data-feedback-vote="helpful">👍 役に立った</button>
        <button class="article-feedback-button" type="button" data-feedback-vote="not_helpful">👎 役に立たなかった</button>
      </div>
      <p class="article-feedback-status" id="articleFeedbackStatus" aria-live="polite"></p>
      <p class="article-feedback-note">回答は匿名で集計し、個人情報の入力はありません。</p>`;

    // Insert before the whole related-articles block, never before its inner heading.
    // Older articles use div.section-card rather than section for the same block.
    const relatedBlock = (element) => {
      const block = element?.closest('section, .section-card, .article-card');
      return block && block !== mainColumn && mainColumn.contains(block) ? block : null;
    };
    const isRelatedHeading = (heading) => {
      const label = heading.textContent?.normalize('NFKC')
        .replace(/^\s*\d+[.、:)\s]+/, '').replace(/\s+/g, '').trim() || '';
      return label.startsWith('あわせて読みたい')
        || label.startsWith('合わせて読みたい')
        || label === '関連記事';
    };
    const related = relatedBlock(mainColumn.querySelector('#related'))
      || relatedBlock(mainColumn.querySelector('#related-career'))
      || [...mainColumn.querySelectorAll('h2')]
        .filter(isRelatedHeading).map(relatedBlock).find(Boolean)
      || relatedBlock(mainColumn.querySelector('.related-grid'));
    if (related && related.parentElement) related.parentElement.insertBefore(section, related);
    else mainColumn.appendChild(section);
  }

  const endpoint = 'https://pavitnsnmoaiospswiys.supabase.co/functions/v1/article-feedback';
  const publishableKey = 'sb_publishable_J3Muz4RVr7sqDsSTen1LNA_y_mgKAyG';
  const voterKeyStorage = 'denkicontrol-feedback-voter-key';
  const voteStorage = `denkicontrol-feedback:${articleSlug}`;
  const status = section.querySelector('#articleFeedbackStatus');
  const buttons = [...section.querySelectorAll('[data-feedback-vote]')];
  if (!status || buttons.length === 0) return;

  let locked = false;
  const memoryStore = new Map();
  const storage = {
    get(key) {
      try { return localStorage.getItem(key); }
      catch { return memoryStore.get(key) || null; }
    },
    set(key, value) {
      try { localStorage.setItem(key, value); }
      catch { memoryStore.set(key, value); }
    }
  };

  const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

  const makeVoterKey = () => {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') return window.crypto.randomUUID();
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
      const random = Math.random() * 16 | 0;
      const value = char === 'x' ? random : (random & 0x3 | 0x8);
      return value.toString(16);
    });
  };

  const getVoterKey = () => {
    let key = storage.get(voterKeyStorage);
    if (!key || !uuidRe.test(key)) {
      key = makeVoterKey();
      storage.set(voterKeyStorage, key);
    }
    return key;
  };

  const renderSelection = (vote) => {
    buttons.forEach((button) => {
      const selected = button.dataset.feedbackVote === vote;
      button.classList.toggle('is-selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
  };

  const lockVote = (vote, notice = message.locked) => {
    locked = true;
    storage.set(voteStorage, vote);
    renderSelection(vote);
    buttons.forEach((button) => {
      button.disabled = true;
      button.style.cursor = 'default';
    });
    status.textContent = notice;
  };

  buttons.forEach((button) => button.setAttribute('aria-pressed', 'false'));

  const previousVote = storage.get(voteStorage);
  if (previousVote === 'helpful' || previousVote === 'not_helpful') {
    lockVote(previousVote);
  }

  const submitVote = async (vote) => {
    if (locked) return;
    buttons.forEach((button) => { button.disabled = true; });
    status.textContent = message.sending;

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': publishableKey
        },
        body: JSON.stringify({ article_slug: articleSlug, vote, voter_key: getVoterKey() })
      });

      let payload = null;
      try { payload = await response.json(); } catch {}

      if (response.status === 409 && payload?.error === 'already_voted') {
        const existingVote = payload.vote === 'helpful' || payload.vote === 'not_helpful' ? payload.vote : vote;
        lockVote(existingVote);
        return;
      }

      if (!response.ok) {
        throw new Error(`feedback request failed: ${response.status}`);
      }

      lockVote(vote, message.accepted);
    } catch (error) {
      console.error('[article feedback]', error);
      status.textContent = message.failed;
    } finally {
      if (!locked) buttons.forEach((button) => { button.disabled = false; });
    }
  };

  buttons.forEach((button) => {
    button.addEventListener('click', (event) => {
      event.stopImmediatePropagation();
      submitVote(button.dataset.feedbackVote);
    });
  });
})();
