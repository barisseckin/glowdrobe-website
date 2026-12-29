/* Flat garment drawings, tinted with the colour of the piece. Shapes match WebToolPrompts.SHAPES in the back-end. */
(function () {
  // {c} is the garment's colour; .l lines are drawn on top in ink.
  var L = ' fill="none" class="l"';
  var S = {
    tshirt: '<path d="M36 18 14 28l8 20 9-4v40h38V44l9 4 8-20-22-10c-3 7-25 7-28 0z"/><path' + L + ' d="M31 44V34M69 44V34"/>',
    shirt: '<path d="M38 14 20 23 12 66l11 3 7-28v45h40V41l7 28 11-3-8-43-18-9-12 9z"/><path' + L + ' d="m38 14 12 11 12-11M50 25v61M30 41V32M70 41V32"/><path' + L + ' d="m44 32 6-7 6 7"/>',
    sweater: '<path d="M37 16 21 24 11 70l12 4 7-28v38h40V46l7 28 12-4-10-46-16-8c-4 6-22 6-26 0z"/><path' + L + ' d="M30 77h40M37 16c1 10 25 10 26 0M12 65l12 4M88 65l-12 4M30 46V36M70 46V36"/>',
    hoodie: '<path d="M36 22c-2-14 30-14 28 0l15 7 10 42-12 3-7-26v37H30V48l-7 26-12-3 10-42z"/><path' + L + ' d="M36 22c4 12 24 12 28 0M45 31v12M55 31v12M37 74l4-14h18l4 14zM30 80h40"/>',
    blazer: '<path d="M38 13 20 22 12 70l12 3 6-26v41h40V47l6 26 12-3-8-48-18-9-12 32z"/><path' + L + ' d="M38 13 34 28l5 4-3 4 14 22 14-22-3-4 5-4-4-15M50 58v30M34 68h9M57 68h9"/>',
    jacket: '<path d="M37 16 20 24 11 68l12 4 7-24v34h40V48l7 24 12-4-9-44-17-8c-4 5-22 5-26 0z"/><path' + L + ' d="M50 20v62M37 16c1 8 25 8 26 0M30 76h40M35 58l8-4M65 58l-8-4"/>',
    coat: '<path d="M38 9 21 17 13 62l11 3 6-22-4 51h48l-4-51 6 22 11-3-8-45-17-8-12 22z"/><path' + L + ' d="m38 9-4 14 16 18 16-18-4-14M50 41v53M29 54h42M34 66h8M58 66h8"/>',
    dress: '<path d="M37 9c0 12-4 15-4 20 0 6 5 9 5 14L22 92h56L62 43c0-5 5-8 5-14 0-5-4-8-4-20h-5c-2 10-14 10-16 0z"/><path' + L + ' d="M38 43h24M42 52l-6 38M58 52l6 38"/>',
    trousers: '<path d="M32 9h36l6 82H56L50 36l-6 55H26z"/><path' + L + ' d="M31 17h38M50 17v19M40 24l-4 60M60 24l4 60"/>',
    jeans: '<path d="M31 9h38l5 82H56L50 38l-6 53H26z"/><path' + L + ' d="M30 17h40M50 17v21M31 25c6 2 9-2 10-8M69 25c-6 2-9-2-10-8M27 84h17M56 84h17"/>',
    skirt: '<path d="M34 16h32l14 66c-18 7-42 7-60 0z"/><path' + L + ' d="M33 24h34M42 32l-6 50M58 32l6 50"/>',
    shorts: '<path d="M28 20h44l8 52H54l-4-24-4 24H20z"/><path' + L + ' d="M27 29h46M50 29v19M21 65h26M53 65h26"/>',
    sneakers: '<path d="M10 42c8 3 16 0 20-9l10 3c10 15 24 17 40 21 9 2 11 8 10 15H10z"/><path d="M8 70h83v7H8z" class="w"/><path' + L + ' d="M10 70h81M40 47l7-5M48 53l6-6M57 57l5-6M10 57c10 0 14 4 16 13"/>',
    boots: '<path d="M34 10h27v46c10 5 24 6 26 20v8H34z"/><path' + L + ' d="M34 76h53M34 20h27M52 34v18"/><path d="M34 84h14v7H34z" class="k"/>',
    heels: '<path d="M12 30c10 2 14 12 24 20 14 11 32 12 46 18 6 3 7 7 6 10H62C44 78 34 62 24 55l-4 33h-5z"/><path' + L + ' d="M24 55C20 48 16 40 12 30M50 57c4 8 12 13 24 14"/>',
    loafers: '<path d="M9 48c10-6 20-6 28-2 12 6 24 8 40 11 11 2 14 8 13 15H9z"/><path' + L + ' d="M9 68h81M37 46c-2 8 2 14 10 15l10-9M44 56l8 4"/><path d="M9 72h24v7H9z" class="k"/>',
    sandals: '<path d="M10 62c20-3 50 3 78 6 3 4 2 8-1 10H10z"/><path d="M20 63c2-16 10-26 18-26l5 5c-8 3-13 11-14 22zM52 65c2-10 8-16 15-17l12 19z"/><path' + L + ' d="M10 71h78"/>',
    bag: '<path d="M34 42c0-34 32-34 32 0" fill="none"/><path d="M18 42h64l6 44H12z"/><path' + L + ' d="M18 54h64M46 54v8h8v-8"/>',
    hat: '<path d="M28 58c0-36 44-36 44 0 14 2 20 6 20 10 0 12-84 12-84 0 0-4 6-8 20-10z"/><path' + L + ' d="M28 58c10 6 34 6 44 0M28 51c10 6 34 6 44 0"/>',
    scarf: '<path d="M30 16c12-8 28-8 40 0 6 8 2 16-6 20l8 50H54l-6-46C32 38 22 28 30 16z"/><path' + L + ' d="M32 20c10 10 26 12 38 4M48 40l16-4M56 78h15M70 86v5M64 86v5M58 86v5"/>',
    belt: '<path d="M8 42h84v16H8z"/><path' + L + ' d="M62 50h2M70 50h2M78 50h2"/><path d="M34 36h20v28H34zm5 5v18h10V41z" fill-rule="evenodd" class="m"/>',
    sunglasses: '<path d="M44 43c3-4 9-4 12 0M10 40l-3-6M90 40l3-6" fill="none"/><path d="M10 38h34c2 18-4 26-16 26S9 56 10 38zM56 38h34c1 18-6 26-18 26S54 56 56 38z"/>',
    jewelry: '<path d="M22 14c0 40 14 54 28 54s28-14 28-54h-6c0 34-11 47-22 47S28 48 28 14z"/><circle cx="50" cy="76" r="10"/><path' + L + ' d="m46 76 4-5 4 5-4 5z"/>',
    umbrella: '<path d="M50 14V9M50 52v32c0 10-14 10-14 0" fill="none"/><path d="M8 52c4-50 80-50 84 0-6-6-14-6-20 0-6-6-16-6-22 0-6-6-16-6-22 0-6-6-14-6-20 0z"/><path' + L + ' d="M50 15c-14 8-20 22-22 37M50 15c14 8 20 22 22 37"/>',
    other: '<path d="M50 30 12 62c-4 4-2 10 4 10h68c6 0 8-6 4-10z"/><path' + L + ' d="M50 30v-6c10-2 10-14 0-14-6 0-8 4-8 7"/>'
  };
  window.GD_GARMENT = function (shape, hex) {
    var color = /^#[0-9a-f]{6}$/i.test(hex) ? hex : '#B9B2C6';
    var n = parseInt(color.slice(1), 16);
    var dark = (0.299 * (n >> 16) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255)) < 90;
    var line = dark ? 'rgba(255,255,255,.55)' : 'rgba(20,16,31,.6)';
    var body = (S[shape] || S.other)
      .replace(/class="l"/g, 'stroke="' + line + '" stroke-width="1.8"')
      .replace(/class="w"/g, 'fill="#fff"').replace(/class="k"/g, 'fill="#2A2433"').replace(/class="m"/g, 'fill="#D4AF6A"');
    return '<svg viewBox="0 0 100 100" aria-hidden="true" fill="' + color + '" stroke="#14101F" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">' + body + '</svg>';
  };
})();
