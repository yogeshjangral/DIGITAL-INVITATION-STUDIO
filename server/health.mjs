// Read one constant from each required schema area. No row data leaves SQL.
const probeSql=`SELECT 1 AS ok,
  (SELECT 1 FROM sessions LIMIT 1) AS auth_check,
  (SELECT 1 FROM events LIMIT 1) AS event_check,
  (SELECT 1 FROM publication_queue LIMIT 1) AS queue_check,
  (SELECT 1 FROM simulated_checkouts LIMIT 1) AS order_check,
  (SELECT 1 FROM order_pricing LIMIT 1) AS pricing_check`;

export function createReadinessProbe(store,timeout=2000) {
  let pending;
  return async function ready() {
    // Keep one in-flight query even if callers time out. A stalled database
    // must not accumulate new queries on every monitoring request.
    pending??=Promise.resolve().then(()=>store.get(probeSql))
      .then(row=>row?.ok===1,()=>false)
      .finally(()=>{pending=undefined;});
    let timer;
    try {
      return await Promise.race([pending,new Promise(resolve=>{
        timer=setTimeout(()=>resolve(false),timeout);
      })]);
    } finally { clearTimeout(timer); }
  };
}
