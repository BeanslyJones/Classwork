// NATS process telemetry. No extra dependencies; Windows/Linux/macOS supported by Node.
'use strict';
const os = require('os');
function cpuTimes() { return os.cpus().map(c => ({ busy: Object.entries(c.times).filter(([k]) => k !== 'idle').reduce((a,[,v]) => a+v,0), total: Object.values(c.times).reduce((a,v)=>a+v,0) })); }
function createSystemMetrics(bus, role) {
  let before = cpuTimes(), proc = process.cpuUsage(), at = process.hrtime.bigint();
  const timer = setInterval(() => {
    const after=cpuTimes(), now=process.hrtime.bigint(), usage=process.cpuUsage();
    const seconds=Math.max(.001,Number(now-at)/1e9), cores=after.map((c,i)=>{
      const d=c.total-(before[i]?.total||c.total);
      return d>0?Math.round(100*(c.busy-(before[i]?.busy||c.busy))/d*10)/10:0;
    });
    const cpuMicros=(usage.user-proc.user)+(usage.system-proc.system);
    bus.publish('sys.proc.'+role, { role,pid:process.pid,t:Date.now(),cpuCorePercent:+(cpuMicros/(seconds*10000)).toFixed(1),rssMB:+(process.memoryUsage().rss/1048576).toFixed(1),cores, bus:bus.metrics?.() });
    before=after;proc=usage;at=now;
  },1000);
  timer.unref();
  return ()=>clearInterval(timer);
}
module.exports={createSystemMetrics};
