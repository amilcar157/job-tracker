export function exportRAVPdf(apps, userInfo) {
  const sorted = [...apps].sort((a, b) => a.date.localeCompare(b.date));
  const byMonth = {};
  sorted.forEach((a) => {
    const k = a.date.slice(0, 7);
    if (!byMonth[k]) byMonth[k] = [];
    byMonth[k].push(a);
  });

  const monthNames = ["Januar","Februar","März","April","Mai","Juni",
    "Juli","August","September","Oktober","November","Dezember"];

  const resultLabel = (s) => ({
    applied: "noch offen", pending: "noch offen",
    interview: "Vorstellungsgespräch", offer: "Anstellung", rejected: "Absage",
  })[s] || "noch offen";

  let pagesHtml = "";

  Object.entries(byMonth).forEach(([key, monthApps]) => {
    const [year, month] = key.split("-");
    const monthLabel = `${monthNames[parseInt(month) - 1]} ${year}`;

    for (let i = 0; i < monthApps.length; i += 8) {
      const chunk = [...monthApps.slice(i, i + 8)];
      while (chunk.length < 8) chunk.push(null);

      const rowsHtml = chunk.map((a) => {
        if (!a) return `<tr style="height:40px">
          <td class="cd"></td><td class="cf"></td><td class="cr"></td>
          <td class="ck"></td><td class="ck"></td><td class="ck"></td>
          <td class="ck"></td><td class="ck"></td><td class="ck"></td>
          <td class="ck"></td><td class="ck"></td><td class="ck"></td><td class="ck"></td>
        </tr>`;
        const [, m, d] = (a.date || "").split("-");
        const res = resultLabel(a.status);
        return `<tr style="height:40px">
          <td class="cd" style="text-align:center;font-size:8pt">${d||""}<br/><span style="color:#666;font-size:7pt">${m||""}</span></td>
          <td class="cf" style="font-size:7.5pt;line-height:1.3;padding:3px 4px">${a.company}${a.address ? `<br/><span style="color:#555;font-size:6.5pt">${a.address}</span>` : ""}</td>
          <td class="cr" style="font-size:8pt;padding:3px 4px">${a.role}</td>
          <td class="ck"></td>
          <td class="ck">${a.pensum === "Vollzeit" ? "✓" : ""}</td>
          <td class="ck">${a.pensum !== "Vollzeit" ? "100" : ""}</td>
          <td class="ck">${a.type === "elektronisch" ? "✓" : ""}</td>
          <td class="ck">${a.type === "persoenlich" ? "✓" : ""}</td>
          <td class="ck">${a.type === "telefonisch" ? "✓" : ""}</td>
          <td class="ck">${res === "noch offen" ? "✓" : ""}</td>
          <td class="ck">${res === "Vorstellungsgespräch" ? "✓" : ""}</td>
          <td class="ck">${res === "Anstellung" ? "✓" : ""}</td>
          <td class="ck">${res === "Absage" ? "✓" : ""}</td>
        </tr>`;
      }).join("");

      pagesHtml += `
      <div class="page">
        <div style="display:flex;justify-content:space-between;margin-bottom:5px;align-items:flex-start">
          <div>
            <div style="font-size:7.5pt;color:#555">Arbeitslosenversicherung</div>
            <div style="font-size:11pt;font-weight:bold">Nachweis der persönlichen Arbeitsbemühungen</div>
          </div>
          <div style="font-size:7pt;color:#555;text-align:right">Einzureichen beim RAV<br/>bis spätestens am 5. Tag des Folgemonats</div>
        </div>
        <table style="width:100%;border-collapse:collapse;margin-bottom:6px">
          <tr>
            <td style="border:1px solid #000;padding:4px 6px;width:45%"><div style="font-size:6.5pt;color:#666">Name und Vorname</div><div style="font-size:10pt;font-weight:bold">${userInfo.name}</div></td>
            <td style="border:1px solid #000;padding:4px 6px;width:35%"><div style="font-size:6.5pt;color:#666">AHV-Nr.</div><div style="font-size:10pt;font-weight:bold">${userInfo.ahv || ""}</div></td>
            <td style="border:1px solid #000;padding:4px 6px;width:20%"><div style="font-size:6.5pt;color:#666">Monat und Jahr</div><div style="font-size:10pt;font-weight:bold">${monthLabel}</div></td>
          </tr>
        </table>
        <table class="mt">
          <thead>
            <tr>
              <th rowspan="2" class="th cd">Datum<br/><span style="font-weight:normal;font-size:6pt">Tag/Mon</span></th>
              <th rowspan="2" class="th cf">Firma, Adresse<br/>Kontakt, Tel.</th>
              <th rowspan="2" class="th cr">Stellenbezeichnung</th>
              <th rowspan="2" class="th ck" style="font-size:6pt">Zuw.<br/>RAV</th>
              <th colspan="2" class="th" style="font-size:7pt">Pensum</th>
              <th colspan="3" class="th" style="font-size:7pt">Bewerbung</th>
              <th colspan="4" class="th" style="font-size:7pt">Ergebnis der Bewerbung</th>
            </tr>
            <tr>
              <th class="th ck" style="font-size:6pt">Voll-<br/>zeit</th>
              <th class="th ck" style="font-size:6pt">Teil-<br/>zeit%</th>
              <th class="th ck" style="font-size:6pt">Brief/<br/>elektr.</th>
              <th class="th ck" style="font-size:6pt">Per-<br/>sönl.</th>
              <th class="th ck" style="font-size:6pt">Tel.</th>
              <th class="th ck" style="font-size:5.5pt">noch<br/>offen</th>
              <th class="th ck" style="font-size:5.5pt">Vor-<br/>stell.</th>
              <th class="th ck" style="font-size:5.5pt">An-<br/>stell.</th>
              <th class="th ck" style="font-size:5.5pt">Ab-<br/>sage</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
        <div style="margin-top:10px;border:1px solid #ccc;padding:5px 7px;font-size:7pt;color:#444;line-height:1.4">
          Die versicherte Person muss der zuständigen Amtsstelle für jede Kontrollperiode bis spätestens am 5. Tag des Folgemonats die Bemühungen einreichen (Art. 26 AVIV).
        </div>
        <div style="margin-top:14px;display:flex;gap:40px;font-size:9pt">
          <div>Datum: _______________________</div>
          <div>Unterschrift: _______________________</div>
        </div>
      </div>`;
    }
  });

  const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
  <style>
    *{box-sizing:border-box;margin:0;padding:0}
    body{font-family:Arial,Helvetica,sans-serif;font-size:9pt}
    .page{width:190mm;margin:8mm auto;page-break-after:always}
    .page:last-child{page-break-after:avoid}
    .mt{width:100%;border-collapse:collapse;font-size:8pt}
    .mt td,.mt th{border:1px solid #000;vertical-align:middle}
    .th{text-align:center;padding:2px;background:#f0f0f0}
    .cd{width:44px;padding:2px;text-align:center}
    .cf{width:22%}
    .cr{min-width:80px}
    .ck{width:30px;text-align:center;font-size:10pt}
    @media print{body{margin:0}.page{margin:0;width:100%}}
  </style></head><body>
  ${pagesHtml}
  <script>window.onload=()=>window.print()<\/script>
  </body></html>`;

  const w = window.open("", "_blank");
  w.document.write(html);
  w.document.close();
}
