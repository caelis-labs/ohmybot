async page => {
  const base = await page.evaluate(() => location.origin);
  if (!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(base)) {
    throw new Error('Open the local site in a clean Playwright session first');
  }

  const errors = [];
  const verify = (value, message) => { if (!value) throw new Error(message); };
  const capture = error => errors.push(error.message);
  const monitor = request => {
    if (!request.url().startsWith(base+'/') && !request.url().startsWith('data:')) errors.push('External request');
    if (request.method() !== 'GET' || request.url().includes('Moonbeam')) errors.push('Unexpected submission');
  };
  page.on('pageerror', capture);
  page.on('request', monitor);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const el = selector => page.locator(selector);
  try {
    for (const [path, width] of [['/zh-cn/', 390], ['/', 1280]]) {
      await page.setViewportSize({ width, height: 850 });
      await page.goto(base + path + '#download');
      await page.waitForURL(base + path + 'download/');
      await page.goto(base + path);
      await el('[data-reset]').click();
      await el('[data-jump="0"]').click();
      verify(await el('.notebook').isVisible(), 'Notebook not open');
      await el('.notebook [data-next]').click();
      verify(await el('.worker-title small').innerText() === 'Harness B', 'Wrong design runtime');
      await el('.split-toggle').click();
      verify(await el('.workspace').isHidden(), 'Split toggle');
      await el('[data-job="2"]').click();
      verify(await el('[data-save]').isHidden(), 'Export before confirmation');
      await el('.delivery [data-next]').click();
      await el('[name=show]').fill('   ');
      verify(!await el('.choices').evaluate(f => f.checkValidity()), 'Blank title accepted');
      await el('[name=show]').fill('Moonbeam');
      for (const tone of ['dawn', 'tide']) {
        await el(`[value="${tone}"]`).check();
        await el('.artwork img').evaluate(img => img.decode());
        verify((await el('.artwork img').getAttribute('src')).includes(tone), 'Palette mismatch');
      }
      await el('[name=remember]').check();
      verify(await page.evaluate(() => !localStorage.getItem('night-radio-palette')), 'Saved before confirmation');
      await el('button[type=submit]').click();
      verify(await el('.receipt').innerText(), 'Missing receipt');
      verify(await el('.delivery h3').innerText() === 'Moonbeam', 'Delivery title mismatch');
      const [file] = await Promise.all([page.waitForEvent('download'), el('[data-save]').click()]);
      verify(file.suggestedFilename() === 'night-radio.png', 'Missing PNG');
      verify(await el('[data-job="2"] [data-status=done]').isVisible(), 'Missing completion');
      await el('.delivery [data-next]').click();
      await el('[name=show]').fill('Changed');
      await el('[data-job="2"]').click();
      verify(await el('[data-save]').isHidden(), 'Stale approval');
      await page.reload();
      verify(await el('[value=tide]').isChecked(), 'Palette not restored');
      verify(await el('[name=show]').inputValue() !== 'Changed', 'Title persisted');
      await el('[data-job="0"]').click();
      verify(await el('[data-preference]').isVisible(), 'Notebook preference missing');
      await el('[data-reset]').click();
      verify(await el('[value=dusk]').isChecked(), 'Did not reset');
      verify(await page.evaluate(() => !localStorage.getItem('night-radio-palette')), 'Did not remove preference');
      for (let i = 0; i < 2; i++) {
        const offset = await el('[data-theme-toggle] svg:visible').evaluate(icon => {
          const center = element => {
            const box = element.getBoundingClientRect();
            return box.top + box.height / 2;
          };
          return center(icon) - center(document.querySelector('.header-inner'));
        });
        verify(Math.abs(offset) < 1, 'Theme icon is off center');
        if (i === 0) await el('[data-theme-toggle]').click();
      }
      const theme = await page.evaluate(() => document.documentElement.dataset.theme);
      await el('.language-link').click();
      await page.waitForURL(base + (path === '/' ? '/zh-cn/' : '/'));
      verify(theme === await page.evaluate(() => document.documentElement.dataset.theme), 'Theme lost');
      if (width < 981) {
        await el('[data-nav-toggle]').click();
        await el('.mobile-nav [href="#character"]').click();
        verify(await el('.mobile-nav').isHidden(), 'Menu remains open');
      }
      await el('#a2ui .detail-link').click();
      await page.waitForURL('**/docs/workspace/#section-4');
      verify((await el('#section-4 h2').innerText()).includes('A2UI'), 'Guide link failed');
    }
    verify(!errors.length, errors.join(', '));
    return 'Bilingual workspace smoke passed';
  } finally {
    page.off('pageerror', capture);
    page.off('request', monitor);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
  }
}
