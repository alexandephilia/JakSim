export function buildRailAudit(fleet, stations, crossings, transactions) {
  const activeByService = { krl: 0, kai: 0, ars: 0, mrt: 0, lrt: 0 };
  const trains = fleet.map(t => {
    if (t.idle <= 0) activeByService[t.service] = (activeByService[t.service] || 0) + 1;
    const h = Math.max(0, Math.min(t.c.pl.L, t.h));
    const p = t.c.pl.at(h);
    return {
      id: t.id, svc: t.service, series: t.series, corr: t.c.corrName,
      x: Math.round(p[0]), y: +t.c.yAt(h).toFixed(1), z: Math.round(p[1]),
      v: +(t.v || 0).toFixed(1), idle: +(t.idle || 0).toFixed(1), dwell: +(t.dwell || 0).toFixed(1),
      doorOpen: +(t.doorOpen || 0).toFixed(2), stop: t.stopInfo?.name || null,
      passengers: t.passengers?.size ?? 0, crossing: t.passengersCrossing ?? 0,
    };
  });
  return {
    corridors: (fleet.MAIN || []).map(c => ({ name: c.corrName, lenM: Math.round(c.pl.L), stops: c.stopsBySvc })),
    totalTrains: trains.length, activeByService, stations: stations.length,
    transactions: transactions.getConservationAudit(),
    ...crossings.summary(),
    trains,
  };
}
