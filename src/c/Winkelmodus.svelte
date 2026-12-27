<script>
  // In de winkel: groot, veel contrast, werkt zonder internet. Vinkjes worden meteen bewaard.
  import { V, X, ZOEK } from '../lib/iconen.js';
  import { S, producten, eur, pakTekst, sluit, koopItem, vinkExtra, extraPrijs, prijsBron, losVoor, open } from '../lib/staat.svelte.js';
  import { AFD, regels } from '../lib/lijst.js';
  import { tel } from '../lib/geld.js';
  import { kaalTekst } from '../lib/tekst.js';
  let zoek = $state(''), toonAf = $state(false), alle = $derived(regels()), winkels = $derived([...new Set(alle.map((i) => i.winkel))].sort()), gekozen = $state(null), online = $state(navigator.onLine);
  let winkel = $derived(winkels.includes(gekozen) ? gekozen : (winkels.find((w) => alle.some((i) => i.winkel === w && !i.af)) ?? winkels[0]));
  let hier = $derived(alle.filter((i) => i.winkel === winkel)), week = $derived(Math.min(...hier.filter((i) => !i.af).map((i) => i.week), 99)), nu = $derived(hier.filter((i) => week === 99 || i.week === week));
  let rijen = $derived([...nu.map((i) => ({ k: i.sleutel, naam: producten[i.id].naam, n: i.n, sub: pakTekst(producten[i.id]), kost: i.kost, zeker: prijsBron(i.id, i.winkel).zeker, af: i.af, afd: producten[i.id].afdeling, tik: () => koopItem(i) })), ...S.extra.map((x) => ({ k: x.id, naam: x.naam, n: x.n, sub: '', kost: (extraPrijs(x) ?? 0) * x.n, zeker: !!x.prijs, af: x.af, afd: producten[x.prod]?.afdeling ?? 'Andere', tik: () => vinkExtra(x) }))]);
  let zicht = $derived(rijen.filter((r) => (toonAf || !r.af) && (!zoek.trim() || kaalTekst(r.naam).includes(kaalTekst(zoek.trim())))));
  let groepen = $derived([...AFD, 'Andere'].map((a) => [a, zicht.filter((r) => r.afd === a)]).filter((g) => g[1].length)), open_ = $derived(rijen.filter((r) => !r.af)), kar = $derived(rijen.filter((r) => r.af));
  $effect(() => { let slot; const vraag = async () => { try { if (!document.hidden) slot = await navigator.wakeLock?.request('screen'); } catch { /* niet ondersteund */ } }; vraag(); document.addEventListener('visibilitychange', vraag); return () => { document.removeEventListener('visibilitychange', vraag); slot?.release(); }; });
</script>
<svelte:window ononline={() => (online = true)} onoffline={() => (online = false)} />
<div class="full wm" role="dialog" aria-modal="true" aria-label="Winkelmodus">
  <div class="wmk"><h2 class="grow">{winkel ?? 'Winkelen'}</h2>{#if !online}<span class="badge oud">Offline, alles wordt bewaard</span>{/if}<button class="ib" onclick={sluit} aria-label="Winkelmodus sluiten">{@html X}</button></div>
  {#if winkels.length > 1}<div class="hs">{#each winkels as w}<button class="chip" aria-pressed={w === winkel} onclick={() => (gekozen = w)}>{w}</button>{/each}</div>{/if}
  <div class="pad" style="padding-block:8px"><label class="search">{@html ZOEK}<input bind:value={zoek} placeholder="Zoek op je lijst" aria-label="Zoek op je lijst" autocomplete="off" /></label></div>
  <div class="scr"><div class="pad" style="padding-bottom:28px">
    {#each groepen as [a, l] (a)}<p class="afd">{a}</p><div class="grp">{#each l as r (r.k)}<button class="it" style="width:100%" role="checkbox" aria-checked={r.af} onclick={r.tik}><span class="ck">{@html V}</span><span class="grow x"><span class="nm">{r.n} × {r.naam.toLowerCase()}</span>{#if r.sub}<br><span class="sm mut">{r.sub}</span>{/if}</span><b>{r.kost ? (r.zeker ? '' : '± ') + eur(r.kost) : ''}</b></button>{/each}</div>{/each}
    {#if !open_.length}<div class="leeg"><h2>Alles ligt in je kar</h2>{#if winkel && losVoor(winkel).length}<p class="mut">Geef aan de kassa het echte bedrag in.</p><button class="btn" onclick={() => open('ticket', { winkel })}>Kasticket ingeven</button>{/if}</div>{:else if !zicht.length}<p class="mut mt">Niets gevonden op je lijst.</p>{/if}
    {#if kar.length}<button class="lk mt" onclick={() => (toonAf = !toonAf)}>{toonAf ? 'Verberg' : 'Toon'} wat in je kar ligt ({kar.length})</button>{/if}
  </div></div>
  <div class="loop"><span aria-live="polite">In je kar, geschat<br><b>{eur(tel(kar, (r) => r.kost))}</b></span><span class="rt">Nog {open_.length} te gaan<br>± {eur(tel(open_, (r) => r.kost))}</span></div>
</div>
