const go=n=>p.evaluate(n=>{for(let i=0;i<n;i++){__toy.tick(1/60);if(i%2==0)__toy.pre()}},n);const G=JSON.parse(await p.evaluate(()=>JSON.stringify(__toy.G||null)))||{tap:[-.55,-1.75],hold:[.6,-.85],to:[-.8,-1.1],hat:[.25,1.45]};
if(await p.evaluate(()=>__toy.sim.inset(0,3.6)>0))Object.assign(G,{tap:[.4,-1.2],hold:[-.6,-.6],to:[.9,-1.2],hat:[-.2,2.5]});
await snap('01rest');
await p.evaluate(q=>__toy.sim.press('a',...q,{r:.5}),G.tap);await go(5);await p.evaluate(()=>__toy.sim.release('a'));await go(40);await snap('02tap');
await p.evaluate(q=>__toy.sim.press('a',...q,{r:.5}),G.hold);await go(9);await snap('03hold150ms');await go(36);await snap('04hold750ms');await p.evaluate(()=>__toy.sim.release('a'));await go(60);await snap('05released1s');
await p.evaluate(q=>__toy.sim.press('a',...q,{r:.5}),G.hold);await p.evaluate(([a,b])=>{for(let i=0;i<60;i++){__toy.sim.move('a',a[0]+(b[0]-a[0])*i/60,a[1]+(b[1]-a[1])*i/60);__toy.tick(1/60);if(i%2==0)__toy.pre()}__toy.sim.release('a')},[G.hold,G.to]);await go(30);await snap('06drag');
await p.evaluate(q=>__toy.sim.press('b',...q,{r:.5}),G.hat);await go(40);await p.evaluate(()=>__toy.sim.release('b'));await go(20);await snap('07hat');
