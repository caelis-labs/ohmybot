import type { APIRoute } from 'astro';

// One landscape, composed for the full-width horizon and the square radio cover.
const palettes = {
  dusk: ['#181937','#444283','#ac76ad','#ffac95','#514c88','#373967','#202440','#101632','#8c76ad'],
  dawn: ['#dbe8ff','#f2edff','#ffcdbb','#ffdfa3','#aaa0ce','#7778ad','#424971','#292e53','#909fd1'],
  tide: ['#082e4f','#10627c','#47baa9','#ffe5a6','#427f89','#266372','#163a56','#072139','#428499'],
  'christmas-dusk': ['#0c171e','#17333b','#2b5656','#d8ae74','#2b4b4d','#1c3739','#132729','#0a171a','#355e5f'],
  'christmas-dawn': ['#d6e6f0','#ebf3f5','#f4dfc7','#fbe2b2','#8aa9a4','#5c807b','#2d504b','#18322f','#7ba1a1'],
};
type Tone = keyof typeof palettes;
export function getStaticPaths() {
  return ['dawn','dusk','christmas-dawn','christmas-dusk','cover-dawn','cover-dusk','cover-tide'].map(scene => ({params:{scene}}));
}

export const GET: APIRoute = ({params}) => {
  const cover = params.scene!.startsWith('cover-');
  const tone = params.scene!.replace('cover-', '') as Tone;
  const [sky, middle, blush, gold, far, near, hill, ink, water] = palettes[tone];
  const xmas = tone.startsWith('christmas-');
  const day = tone === 'dawn' || tone === 'christmas-dawn';
  let seed = 712;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const repeat = (n:number, draw:(i:number)=>string) => Array.from({length:n},(_,i)=>draw(i)).join('');
  const sunX = cover ? 730 : 663;
  const stars = repeat(cover ? 260 : 400, i => {
    const x = Math.floor(rand()*1600), y = Math.floor(rand()*510);
    return i%23 ? `<circle cx="${x}" cy="${y}" r="${(.4+rand()*1.3).toFixed(1)}"/>` :
      `<path transform="translate(${x} ${y})" d="M-7 0Q0 0 0 -10Q0 0 7 0Q0 0 0 10Q0 0 -7 0"/>`;
  });
  const ridge = (depth:number,color:string) => {
    let path='M0 689';
    let noise=0;
    for(let x=0;x<=1600;x+=4){
      noise=noise*.88+(rand()-.5)*8;
      const y=652 - Math.abs(x-700)*(.14-depth*.023) + depth*28 +
        13*Math.sin(x*.023+depth*2)+21*Math.sin(x*.008+depth)+5*Math.sin(x*.039)+noise;
      path+=`L${x} ${Math.round(y)}`;
    }
    return `<path d="${path}V690H0Z" fill="${color}"/>`;
  };
  const ripples = repeat(560,i=>{
    const y=Math.floor(rand()*196), reflection=i%3===0;
    const x=Math.round(reflection? sunX+(rand()-.5)*(50+y*1.6):rand()*1600);
    return `<path stroke="${reflection?'#fff3b5':i%2?near:'#fff'}" stroke-width="${1+Math.floor(rand()*2)}" d="M${x} ${686+y}h${Math.floor(3+rand()*(9+y*.22))}"/>`;
  });
  const pines=repeat(60,()=>{
    const x=Math.round(rand()*390);
    const y=Math.round(757+x*.28+Math.sin(x/45)*6);
    const h=Math.round((1-x/485)*(64+rand()*116));
    return `<path transform="translate(${x} ${y}) scale(${(h/100).toFixed(2)})" d="M-17 3L-9 -22L-14 -18L-7 -41L-11 -37L-4 -66L-7 -61L0 -100L7 -61L4 -64L11 -38L7 -41L14 -20L9 -23L17 3Z"/>`;
  });
  const xmasSnow = xmas ? repeat(48, i => {
    const x = Math.floor(rand()*1600), y = Math.floor(rand()*650);
    const r = (1.1 + rand()*2.1).toFixed(1);
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="#fffdf6" opacity="${(i%3?0.24:0.46).toFixed(2)}"/>`;
  }) : '';
  const xmasExtras = xmas ? `
  <g opacity="${day ? '.36' : '.52'}">
    <path d="M0 198Q360 112 760 184T1600 132V258Q1140 218 760 250T0 262Z" fill="${day ? '#ffffff' : '#43a082'}" opacity="${day ? '.24' : '.22'}"/>
    <g transform="translate(1152 178)">
      <circle r="34" fill="#ffe9a8" opacity="${day ? '.22' : '.24'}"/>
      <path d="M0-24Q1.5-2.5 18 0Q1.5 2.5 0 24Q-1.5 2.5-18 0Q-1.5-2.5 0-24Z" fill="#fff6d4"/>
    </g>
  </g>
  <g>${xmasSnow}</g>` : '';
  const xmasLighthouseDecor = xmas ? `
    <path d="M-24 -128Q0 -116 24 -128M-27 -74Q0 -60 27 -74" fill="none" stroke="#ffdf8a" stroke-width="2.2" opacity=".88"/>
    <circle cx="-12" cy="-123" r="2.8" fill="#ffeaa8"/><circle cx="0" cy="-120" r="3" fill="#e65b65"/><circle cx="12" cy="-123" r="2.8" fill="#ffeaa8"/>
    <circle cx="-14" cy="-68" r="2.8" fill="#e65b65"/><circle cx="0" cy="-65" r="3" fill="#ffeaa8"/><circle cx="14" cy="-68" r="2.8" fill="#ffeaa8"/>
    <path d="M18 -3l39 -30l38 29h-9L57 -22L28 -3Z" fill="#f7f4ec" opacity=".9"/>
    <g transform="translate(-52 24)">
      <path d="M-18 0L-9 -20L-14 -17L-6 -37L-10 -35L0 -56L10 -35L6 -37L14 -17L9 -20L18 0Z" fill="#184737"/>
      <path d="M0 -61L1.6 -56.6L6 -55L1.6 -53.4L0 -49L-1.6 -53.4L-6 -55L-1.6 -56.6Z" fill="#ffe89b"/>
      <circle cx="-5" cy="-31" r="2.1" fill="#ffe89b"/><circle cx="5" cy="-24" r="2.1" fill="#e65b65"/><circle cx="-4" cy="-14" r="2.1" fill="#ffe89b"/><circle cx="6" cy="-9" r="2.1" fill="#fff4cf"/>
    </g>` : '';
  const xmasSnowCap = xmas ? `<path fill="#f7f4ec" opacity="${day ? '.78' : '.42'}" d="M0 719L122 739L265 777L390 818L510 880H470L368 824L250 784L114 748L0 730ZM1600 719L1490 740L1370 777L1240 824L1100 880H1138L1258 830L1382 784L1496 749L1600 730Z"/>` : '';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${cover?880:1600}" height="880" viewBox="${cover?'377 0 880 880':'0 0 1600 880'}" preserveAspectRatio="none">
  <defs>
   <linearGradient id="sky" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset=".48" stop-color="${middle}"/><stop offset=".7" stop-color="${blush}"/><stop offset=".81" stop-color="${gold}"/></linearGradient>
   <linearGradient id="sea" x2="0" y2="1"><stop stop-color="${blush}"/><stop offset=".25" stop-color="${water}"/><stop offset="1" stop-color="${near}"/></linearGradient>
   <radialGradient id="sun"><stop stop-color="#fffbd9"/><stop offset=".2" stop-color="${gold}" stop-opacity=".85"/><stop offset="1" stop-color="${gold}" stop-opacity="0"/></radialGradient>
   <linearGradient id="beam"><stop stop-color="#fffbd3" stop-opacity="0"/><stop offset="1" stop-color="#fffbd3" stop-opacity=".84"/></linearGradient>
   <linearGradient id="mist"><stop stop-color="${day?'#fbfaff':sky}" stop-opacity=".95"/><stop offset=".48" stop-color="${day?'#fff8f7':sky}" stop-opacity=".06"/><stop offset="1" stop-color="${sky}" stop-opacity="0"/></linearGradient>
  </defs>
  <path fill="url(#sky)" d="M0 0H1600V880H0Z"/>
  <g fill="#fff" opacity="${day ? .85 : .67}">${stars}</g>
  ${xmasExtras}
  <g fill="none" stroke="#fff" opacity=".28">
    <path d="M455 323Q822 169 1462 202M570 329Q870 204 1510 235"/>
    <path d="M823 391Q1121 254 1450 265" stroke-dasharray="4 14"/>
  </g>
  <g fill="#fff5f5" opacity="${day ? .54 : .13}">
    <path d="M860 411l243 -23q64 -33 127 -27q34 -18 116 -21q95 -35 254 -55v53l-510 62zM1373 412l227 -36v14z"/>
    <path d="M0 386q96 1 160 15q113 -5 206 42l331 33l-697 -45zM0 476l331 14l-331 6z"/>
  </g>
  <ellipse cx="${sunX}" cy="611" rx="330" ry="288" fill="url(#sun)"/>
  <circle cx="${sunX}" cy="611" r="64" fill="#fff9d7"/>
  ${cover?'':'<path fill="url(#mist)" d="M0 0H1600V880H0Z"/>'}
  ${ridge(0,far)}${ridge(1,near)}${ridge(2,hill)}
  <path fill="url(#sea)" d="M0 684H1600V880H0Z"/>
  <g opacity=".42">${ripples}</g>
  <path fill="${hill}" d="M698 723l38 -12l27 -5l40 -31l57 -11l34 -27l39 -5l16 -12l82 3l26 27l56 11l31 26l85 18l32 17z"/>
  <g transform="translate(963 625) scale(${cover?1.06:.78})">
    <path d="M-31 17L-17 -170H18L32 17" fill="#fff0d7"/>
    <path d="M3 -170H18L32 17H9" fill="${far}"/>
    <path d="M-22 -113h45l3 31h-51Z" fill="${xmas ? '#b93b44' : '#d06162'}"/>
    <g fill="${ink}"><path d="M-29 -175H29V-164H-29ZM-23 -207L0 -227L23 -207ZM-19 -207H19V-175H-19Z"/>
    <path d="M-6 -230L0 -243L6 -230ZM-8 -145H-2V-130H-8ZM-11 -61H-3V-44H-11ZM-6 -13H5V16H-6Z"/>
    <path d="M-17 -204H16V-178H-17Z" fill="#ffeb9f"/>
    <path d="M-532 -319L-6 -203V-180L-532 -139Z" fill="url(#beam)"/>
    <circle cy="-191" r="55" fill="url(#sun)"/><circle cy="-191" r="10" fill="#ffffec"/>
    <path d="M25 -4l33 -24l31 20v29H25Z" fill="${near}"/><path d="M15 -1l42 -33l41 31h-12L57 -22L26 -1Z"/>
    <path fill="#ffdb8d" d="M44 1h12v11H44ZM68 1h10v11H68Z"/></g>
    ${xmasLighthouseDecor}
  </g>
  <g fill="${ink}"><path d="M774 729l79 -21l25 -24l80 -9l34 -25l19 8l26 -8l64 36l35 30l99 11Z"/>
    <path d="M488 760h84l-16 13h-52ZM531 691v67h-3Z"/><path d="M524 701l-31 54h31ZM535 710v45h28Z" fill="#fff4dc"/>
    <path d="M0 719L122 739L265 777L390 818L510 880H0ZM1600 719L1490 740L1370 777L1240 824L1100 880H1600Z"/>
    <g transform="translate(0 148) scale(1 .8)">${pines}</g><g transform="translate(1600 110) scale(-.9 .85)">${pines}</g>
  </g>
  ${xmasSnowCap}
  <g fill="none" stroke="${hill}" stroke-width="3" stroke-linecap="round">
    <path d="M759 504q17 -1 24 9q3 -12 17 -18M817 486q9 0 14 7q4 -8 13 -11M786 469q7 0 10 4q2 -6 9 -7"/>
  </g></svg>`;
  return new Response(svg, {headers:{'Content-Type':'image/svg+xml'}});
};
