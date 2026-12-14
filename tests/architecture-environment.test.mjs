import test from "node:test";
import assert from "node:assert/strict";
import {calculateSolarPosition} from "../architecture-environment.mjs";

test("solar position is near zenith at the equator around the March equinox noon",()=>{
 const result=calculateSolarPosition({latitude:0,longitude:0,dateTime:"2026-03-20T12:00:00Z",objectHeight:3});
 assert.ok(result.solarAltitudeDegrees>85&&result.solarAltitudeDegrees<=90);
 assert.equal(result.aboveHorizon,true);
 assert.ok(result.shadowLengthMetres>=0&&result.shadowLengthMetres<1);
});

test("solar position reports a below-horizon sun without inventing a shadow",()=>{
 const result=calculateSolarPosition({latitude:51.5,longitude:0,dateTime:"2026-12-21T00:00:00Z",objectHeight:8});
 assert.equal(result.aboveHorizon,false);
 assert.equal(result.shadowLengthMetres,null);
});

test("shadow length scales linearly with object height",()=>{
 const base={latitude:35,longitude:36,dateTime:"2026-06-21T09:00:00Z"};
 const a=calculateSolarPosition({...base,objectHeight:2});
 const b=calculateSolarPosition({...base,objectHeight:4});
 assert.ok(a.aboveHorizon&&b.aboveHorizon);
 assert.ok(Math.abs(b.shadowLengthMetres-2*a.shadowLengthMetres)<1e-9);
});

test("solar inputs reject invalid geographic and height values",()=>{
 assert.throws(()=>calculateSolarPosition({latitude:91,longitude:0,dateTime:"2026-01-01T12:00:00Z"}),RangeError);
 assert.throws(()=>calculateSolarPosition({latitude:0,longitude:181,dateTime:"2026-01-01T12:00:00Z"}),RangeError);
 assert.throws(()=>calculateSolarPosition({latitude:0,longitude:0,dateTime:"invalid"}),TypeError);
 assert.throws(()=>calculateSolarPosition({latitude:0,longitude:0,dateTime:"2026-01-01T12:00:00Z",objectHeight:-1}),RangeError);
});
