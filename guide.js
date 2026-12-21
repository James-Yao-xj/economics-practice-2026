// Each graph uses normalized coordinates, measured from the lower left.
function diagram(graph) {
  const figure = document.createElement('figure');
  const title = textBlock(graph.title, 'figure-title');
  figure.append(title, textBlock(graph.y, 'axis'));
  function svgElement(name, attrs) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', name);
    for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
    return el;
  }
  const svg = svgElement('svg', {viewBox:'0 0 340 229', role:'img', 'aria-label':graph.title});
  const X = x => 18 + 3*x, Y = y => 214 - 1.9*y;
  svg.append(svgElement('path', {d:'M14 12L18 4L22 12M18 4V214H334L326 210M334 214L326 218', stroke:'#525660', fill:'none','stroke-width':1.5}));
  const legend = document.createElement('div');
  legend.className = 'legend';
  for (const [name, vertices] of graph.areas || []) {
    const points = vertices.map(([x,y]) => X(x)+','+Y(y)).join(' ');
    svg.append(svgElement('polygon',{points,fill:'#ffd498','fill-opacity':0.72}));
    const item = textBlock(name,'line-name');
    const key = svgElement('svg',{viewBox:'0 0 26 10',width:26,height:10,'aria-hidden':true});
    key.append(svgElement('rect',{width:26,height:10,fill:'#ffd498'}));
    item.prepend(key);
    legend.append(item);
  }
  graph.lines.forEach(([name, samples], i) => {
    const color = ['#2458b8','#b94719','#613c99','#41454e','#9b2062','#167eac'][i%6];
    const dash = /虚线|自然失业率|辅助线/.test(name) ? '4 4' : ['none','8 3','none','5 3','none','3 3'][i%6];
    const stroke = {stroke:color, 'stroke-dasharray':dash, 'stroke-width':2.5, fill:'none'};
    const points = samples.map(([x,y]) => X(x)+','+Y(y)).join(' ');
    svg.append(svgElement('polyline',{points,...stroke}));
    if (!name) return;
    const item = textBlock(name,'line-name');
    const key = svgElement('svg',{viewBox:'0 0 26 10',width:26,height:10,'aria-hidden':true});
    key.append(svgElement('path',{d:'M0 5H26',...stroke}));
    item.prepend(key);
    legend.append(item);
  });
  const occupied = [];
  (graph.points || []).forEach(([name, x, y], i) => {
    const cx = X(x), cy = Y(y);
    svg.append(svgElement('circle',{cx,cy,r:4.4,stroke:'white','stroke-width':1.5,fill:'#191d27'}));
    if (!name) return;
    const short = name.replace(/\$/g,'');
    const tag = short.length <= 3 && !/[{}_\\]/.test(short) ? short : String(i+1);
    if (tag !== short) legend.append(textBlock(tag+' · '+name, 'line-name'));
    const offsets = [[12,-11],[-12,-11],[12,17],[-12,17],[0,-21],[0,24]];
    const [dx,dy] = offsets.find(([a,b]) => cx+a>14 && cx+a<326 && cy+b>10 && cy+b<224 &&
      occupied.every(([u,v]) => Math.abs(cx+a-u)>25 || Math.abs(cy+b-v)>17)) || offsets[0];
    occupied.push([cx+dx,cy+dy]);
    const label = svgElement('text',{x:cx+dx,y:cy+dy,'text-anchor':'middle',stroke:'white','stroke-width':4,'paint-order':'stroke',fill:'#191d27'});
    label.textContent = tag;
    svg.append(label);
  });
  const caption = document.createElement('figcaption');
  caption.append(textBlock(graph.caption));
  figure.append(svg, textBlock(graph.x,'axis horizontal'), legend, caption);
  return figure;
}

function studyGuide(guide) {
  const section = document.createElement('section');
  section.className = 'guide';
  function heading(label) {
    const h = document.createElement('h3');
    h.textContent = label;
    section.append(h);
  }
  heading('概念拆解');
  const list = document.createElement('dl');
  for (const [name, definition] of guide.concepts) {
    const term = document.createElement('dt'), description = document.createElement('dd');
    term.append(textBlock(name));
    description.append(textBlock(definition));
    list.append(term, description);
  }
  section.append(list);
  heading('解题思路');
  const multiple = guide.steps.length > 1;
  const steps = document.createElement(multiple ? 'ol' : 'div');
  for (const step of guide.steps) {
    const paragraph = textBlock(step);
    if (multiple) {
      const li = document.createElement('li');
      li.append(paragraph);
      steps.append(li);
    } else steps.append(paragraph);
  }
  section.append(steps);
  for (const graph of guide.graphs || []) section.append(diagram(graph));
  return section;
}

// Fetch only the part needed on first expansion. A failed request can be retried.
const guideFiles = new Map();
async function loadGuide(container, q) {
  const file = q.guideFile;
  container.textContent = '正在加载概念与推导…';
  if (!guideFiles.has(file)) {
    guideFiles.set(file, fetch('guides/' + file + '.json?v=1').then(response => {
      if (!response.ok) throw new Error('加载失败');
      return response.json();
    }));
  }
  try {
    const guides = await guideFiles.get(file);
    container.replaceChildren(studyGuide(guides[q.id]));
  } catch {
    guideFiles.delete(file);
    const retry = document.createElement('button');
    retry.textContent = '重新加载详细解析';
    retry.onclick = () => loadGuide(container, q);
    container.replaceChildren(retry);
  }
}
