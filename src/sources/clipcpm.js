const splitCsvLine = (line) => {
  const out=[]; let value=""; let quoted=false;
  for(let i=0;i<line.length;i++){
    const ch=line[i];
    if(ch === '"'){
      if(quoted && line[i+1] === '"'){ value+='"'; i++; } else quoted=!quoted;
    } else if(ch === "," && !quoted){ out.push(value); value=""; }
    else value+=ch;
  }
  out.push(value); return out;
};

export async function discoverFromClipCpm(env) {
  const url=env.CLIPCPM_CAMPAIGNS_URL || "https://clipcpm.com/data/campaigns.csv";
  const response=await fetch(url,{headers:{"user-agent":"ClipArena/0.1"}});
  if(!response.ok) throw new Error(`ClipCPM returned ${response.status}`);
  const lines=(await response.text()).trim().split(/\r?\n/);
  if(lines.length<2) return [];
  const headers=splitCsvLine(lines[0]).map(x=>x.trim());
  return lines.slice(1).map(line=>{
    const values=splitCsvLine(line); const row={};
    headers.forEach((key,index)=>row[key]=values[index] ?? "");
    return row;
  });
}
