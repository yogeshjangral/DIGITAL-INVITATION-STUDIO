import './local-runtime.mjs';
import { orders, simulate, simulationRates, updateOrder } from './checkout.mjs';
import { pricing } from './pricing.mjs';
import { transactions } from './transactions.mjs';
import { orderDocument } from './order-documents.mjs';
import { financials } from './financials.mjs';
import { refundQueue, refundStep } from './refunds.mjs';
import { accountService } from './accounts.mjs';
import * as localAuth from './local-auth.mjs';
import { store, rowLock, snapshots } from './store.mjs';

import {withSimulatorStore} from './site-store.mjs';
import {handle,startPublicationClock as clock,siteRoutes as restrictedRoutes} from './site-routes.mjs';

export const startPublicationClock=interval=>withSimulatorStore(store,()=>clock(interval,store));
export const siteRoutes=restrictedRoutes;

import monitor from '../tools/rights-monitor.cjs';

const {identify,authenticate,sessionAction}=accountService({...localAuth,store,rowLock,
  cookieName:snapshots?'studio_pg':process.env.STUDIO_BETA==='1'?'studio_beta':'studio'});

// Coalesce concurrent admin requests without loading contracts into the API response.
let rightsScan;
let scannedAt=0;
async function rightsStatus() {
  if (!rightsScan || Date.now()-scannedAt>5000) {
    scannedAt=Date.now();
    rightsScan=monitor.scan();
  }
  try { return await rightsScan; }
  catch { rightsScan=undefined; throw Object.assign(Error('Rights check unavailable. Do not release until it passes.'),{status:503}); }
}

const local={authenticate,sessionAction,simulationRates,simulate,orders,updateOrder,orderDocument,refundStep,refundQueue,financials,transactions,pricing,rightsStatus};
export async function api(req,res) {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('Cross-Origin-Resource-Policy','same-origin');
  try {
    res.end(JSON.stringify(await withSimulatorStore(store,()=>handle(req,res,identify,local))));
  } catch (error) {
    req.resume();
    res.statusCode = error.status || 500;
    res.end(JSON.stringify({ error: error.status ? error.message : 'Unable to complete this request.' }));
  }
}
