const {test} = require('node:test');
const assert = require('node:assert/strict');
const katex = require('../vendor/katex/katex.min.js');
const {questions} = require('../questions.json');

function prose(value, id) {
  assert.ok(typeof value === 'string' && value.trim(),id);
  assert.doesNotMatch(value,/不代表|不意味|并非意味着|不严谨|题目有误/,id);
  const pattern = /\$\$([\s\S]+?)\$\$|\$([^$]+?)\$/g;
  assert.ok(!value.replace(pattern,'').includes('$'), id+' '+value);
  for (const [,block,inline] of value.matchAll(pattern)) {
    katex.renderToString(block || inline, {displayMode:!!block,throwOnError:true,strict:'ignore',trust:false});
  }
}
function coordinates(pair,id) {
  assert.equal(pair.length,2,id);
  for(const n of pair) assert.ok(Number.isFinite(n) && n>=0 && n<=100,id+' '+pair);
}
for(const [i,key] of [...'abc'].entries()){
  test('concepts, reasoning and diagrams in '+key,()=>{
    const part=require('../guides/'+key+'.json');
    const expected=questions.slice(i*138,(i+1)*138);
    assert.deepEqual(Object.keys(part).sort(),expected.map(q=>q.id).sort());
    for(const {id} of expected){
      const {concepts,steps,graphs=[]}=part[id];
      assert.ok(concepts.length && steps.length,id);
      for(const pair of concepts){
        assert.equal(pair.length,2,id);
        pair.forEach(t=>prose(t,id));
        assert.match(pair[1],/[\u4e00-\u9fff]/,id);
      }
      steps.forEach(t=>prose(t,id));
      if(+id>=391 && +id<=398) assert.ok(graphs.length,id);
      for(const graph of graphs){
        const {title,x,y,lines,points=[],caption}=graph;
        [title,x,y,caption].forEach(t=>prose(t,id));
        for(const [label,vertices] of graph.areas || []){
          prose(label,id);
          assert.ok(vertices.length>=3,id);
          vertices.forEach(pair=>coordinates(pair,id));
        }
        assert.ok(lines.length,id);
        for(const [label,samples] of lines){
          if(label) prose(label,id);
          assert.ok(samples.length>=2,id);
          samples.forEach(pair=>coordinates(pair,id));
        }
        for(const [label,...pair] of points){
          if(label) prose(label,id);
          coordinates(pair,id);
        }
      }
    }
  });
}
