<script>
  // Eigen product toevoegen of bewerken. Een barcode kan je scannen of typen en opzoeken bij Open Food Facts.
  import Vel from './Vel.svelte';
  import { S, producten, open, sluit, zeg, bewaarProduct, nieuwEigenId } from '../lib/staat.svelte.js';
  import { productOk } from '../lib/eigen.js';
  import { ALLERGENEN } from '../lib/voeding.js';
  import { AFD } from '../lib/lijst.js';
  import { PLAATSEN } from '../lib/teksten.js';
  import { zoekProduct } from '../lib/invoer.js';
  import { OFF, codeOk, zoekCode } from '../lib/barcode.js';
  import { komma, leesGetal } from '../lib/tekst.js';
  let { id = null, scan = false } = $props();
  // svelte-ignore state_referenced_locally
  const b = id ? producten[id] : null;
  let f = $state({ naam: b?.naam ?? '', eenheid: b?.eenheid ?? 'g', pak: komma(b?.pak), prijs: komma(b?.prijs), vers: String(b?.vers ?? 14), plaats: b?.plaats ?? 'kast', afdeling: b?.afdeling ?? AFD[0], groep: b?.groep ?? '', vleesvis: !!b?.vleesvis, allergenen: b?.allergenen ? [...b.allergenen] : [], weet: !!b?.allergenen });
  let code = $state(b?.barcode ?? ''), per100 = $state(b?.per100 ?? null), bron = $state(b?.bron ?? null), bezig = $state(false), melding = $state(''), fout = $state(''), lijkt = $state(null), beeld = $state(null), kijkt = $state(false);
  const kan = 'BarcodeDetector' in globalThis && !!navigator.mediaDevices;
  async function zoek() {
    code = code.replace(/\D/g, ''); melding = ''; lijkt = null; if (!codeOk(code)) return (melding = 'Deze barcode klopt niet. Kijk de cijfers na.');
    const eigen = S.eigenProducten.find((p) => p.barcode === code && p.id !== id); if (eigen) return open('inhuis', { id: eigen.id });
    if (!navigator.onLine) return (melding = 'Je bent offline. Vul het product zelf in, de barcode wordt mee bewaard.');
    bezig = true;
    try { const x = await zoekCode(code); if (!x) melding = 'Niet gevonden bij Open Food Facts. Vul het product zelf in.'; else {
      f.naam = [x.naam, x.merk && !x.naam.includes(x.merk) ? x.merk : ''].filter(Boolean).join(', ').slice(0, 60); if (x.pak) { f.eenheid = x.eenheid; f.pak = komma(x.pak); } if (x.bekend) { f.allergenen = x.allergenen; f.weet = true; } per100 = x.per100 ?? null; bron = OFF.naam; lijkt = zoekProduct(x.naam, producten); melding = 'Gevonden bij Open Food Facts. Vrijwilligers vullen die gegevens in, dus kijk ze na.'; } }
    catch { melding = 'Open Food Facts is nu niet bereikbaar. Vul het product zelf in of probeer later opnieuw.'; } finally { bezig = false; }
  }
  async function film() {
    melding = ''; let stroom; try { stroom = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); } catch { return (melding = 'De camera mag niet gebruikt worden. Typ de cijfers onder de barcode.'); }
    kijkt = true; await new Promise((r) => setTimeout(r)); const d = new BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a'] });
    if (beeld) { beeld.srcObject = stroom; await beeld.play().catch(() => {}); }
    while (kijkt && beeld) { const [x] = await d.detect(beeld).catch(() => []); if (x && codeOk(x.rawValue)) { code = x.rawValue; kijkt = false; zoek(); } await new Promise((r) => setTimeout(r, 200)); }
    stroom.getTracks().forEach((t) => t.stop()); kijkt = false;
  }
  $effect(() => () => { kijkt = false; });
  function bewaar() {
    fout = ''; const p = productOk({ id: id ?? nieuwEigenId(), naam: f.naam, eenheid: f.eenheid, pak: leesGetal(f.pak), prijs: leesGetal(f.prijs), vers: leesGetal(f.vers), plaats: f.plaats, afdeling: f.afdeling, groep: f.groep, vleesvis: f.vleesvis, allergenen: f.weet ? $state.snapshot(f.allergenen) : undefined, per100: $state.snapshot(per100), bron, barcode: code || undefined });
    if (!p) return (fout = f.naam.trim().length < 2 ? 'Geef het product een naam.' : !(leesGetal(f.pak) > 0) ? 'Hoeveel zit er in een pak?' : !(leesGetal(f.prijs) > 0) ? 'Vul in wat een pak ongeveer kost.' : 'Controleer hoeveel dagen het goed blijft (1 tot 3650).');
    bewaarProduct(p); zeg('Product bewaard'); open('inhuis', { id: p.id });
  }
</script>
<Vel titel={id ? 'Product bewerken' : 'Nieuw product'}><div class="pad vorm">
  <div><label class="veld">Barcode, als je die hebt<input bind:value={code} inputmode="numeric" maxlength="14" /></label><div class="bs mt"><button class="btn s" disabled={bezig || !code} onclick={zoek}>{bezig ? 'Even zoeken…' : 'Zoek op'}</button>{#if kan}<button class="btn s lijn" onclick={() => (kijkt ? (kijkt = false) : film())}>{kijkt ? 'Stop camera' : 'Scan met camera'}</button>{:else if scan}<span class="mut sm">Scannen met de camera werkt niet in deze browser. Typ de cijfers.</span>{/if}</div>
    {#if kijkt}<video bind:this={beeld} playsinline muted style="width:100%;border-radius:10px;margin-top:12px"></video>{/if}{#if melding}<p class="sm mt" role="status">{melding}</p>{/if}
    {#if lijkt}<p class="sm mt">Lijkt op <b>{producten[lijkt].naam.toLowerCase()}</b>, dat al in de app zit. <button class="lk" onclick={() => open('inhuis', { id: lijkt })}>Gebruik dat</button></p>{/if}
    <p class="mut sm mt">Opzoeken stuurt enkel de cijfers naar Open Food Facts.</p></div>
  <label class="veld">Naam<input bind:value={f.naam} maxlength="60" /></label>
  <div class="rij2"><label class="veld">Inhoud per pak<input bind:value={f.pak} inputmode="decimal" maxlength="7" /></label><label class="veld">Eenheid<select bind:value={f.eenheid}><option value="g">gram</option><option value="ml">milliliter</option><option value="st">stuks</option></select></label><label class="veld">Prijs per pak, in euro<input bind:value={f.prijs} inputmode="decimal" maxlength="7" /></label><label class="veld">Dagen goed na aankoop<input bind:value={f.vers} inputmode="numeric" maxlength="4" /></label>
    <label class="veld">Bewaar je in<select bind:value={f.plaats}>{#each PLAATSEN as [k, n]}<option value={k}>{n}</option>{/each}</select></label><label class="veld">Afdeling<select bind:value={f.afdeling}>{#each AFD as a}<option>{a}</option>{/each}</select></label></div>
  <button class="schak" role="switch" aria-checked={f.vleesvis} onclick={() => (f.vleesvis = !f.vleesvis)}><b class="grow">Bevat vlees of vis</b><span class="sw"><i></i></span></button>
  <div><button class="schak" role="switch" aria-checked={f.weet} onclick={() => (f.weet = !f.weet)}><span class="grow"><b>Ik weet welke allergenen erin zitten</b><br><span class="mut sm">Anders toont de app “niet bekend”</span></span><span class="sw"><i></i></span></button>
    {#if f.weet}<div class="bs">{#each Object.entries(ALLERGENEN) as [k, n]}<button class="chip" aria-pressed={f.allergenen.includes(k)} onclick={() => (f.allergenen = f.allergenen.includes(k) ? f.allergenen.filter((x) => x !== k) : [...f.allergenen, k])}>{n}</button>{/each}</div>{/if}</div>
</div>{#snippet voet()}<div class="grow">{#if fout}<p class="fout" role="alert" style="margin-bottom:10px">{fout}</p>{/if}<button class="btn breed" onclick={bewaar}>Bewaar product</button></div>{/snippet}</Vel>
