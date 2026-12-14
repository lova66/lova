import test from "node:test";
import assert from "node:assert/strict";
import {createBrandIdentity,updateBrandIdentity,validateBrandIdentity,createBrandBoardSvg,createBrandCss} from "../brand-identity-engine.mjs";
test("creates a valid editable brand identity model with the LOVA palette",()=>{const model=createBrandIdentity({id:"brand-a",brandName:"North Studio"});assert.equal(validateBrandIdentity(model).valid,true);assert.equal(model.colors.primary,"#687747");assert.equal(model.colors.accent,"#e98235");});
test("updates brand mark, lockup, font and color tokens without mutating the source",()=>{const source=createBrandIdentity({id:"brand-b"});const next=updateBrandIdentity(source,{brandName:"Studio",mark:"diamond",layout:"stacked",fontFamily:"Georgia",colors:{primary:"#123456"}});assert.equal(next.mark,"diamond");assert.equal(next.layout,"stacked");assert.equal(next.colors.primary,"#123456");assert.equal(source.mark,"circle");assert.equal(next.revision,1);});
test("rejects invalid colors, marks, layouts and missing names",()=>{const model=createBrandIdentity({id:"brand-c"});assert.throws(()=>updateBrandIdentity(model,{colors:{accent:"red"}}),/Invalid brand color/);assert.throws(()=>updateBrandIdentity(model,{mark:"unknown"}),/Unsupported brand mark/);assert.throws(()=>updateBrandIdentity(model,{layout:"diagonal"}),/Unsupported brand lockup/);assert.throws(()=>updateBrandIdentity(model,{brandName:"   "}),/Brand name is required/);});
test("creates escaped SVG brand boards and CSS design tokens",()=>{const model=updateBrandIdentity(createBrandIdentity({id:"brand-d"}),{brandName:"<Brand>",tagline:"A & B",mark:"leaf"});const svg=createBrandBoardSvg(model),css=createBrandCss(model);assert.match(svg,/<svg xmlns=/);assert.match(svg,/&lt;Brand&gt;/);assert.match(svg,/A &amp; B/);assert.match(css,/--brand-primary: #687747/);assert.match(css,/--brand-accent: #e98235/);});

import {calculateBrandContrast} from "../brand-identity-engine.mjs";
test("calculates WCAG contrast and AA thresholds for brand colors",()=>{
 const blackOnWhite=calculateBrandContrast("#000000","#ffffff");
 assert.equal(blackOnWhite.ratio,21);
 assert.equal(blackOnWhite.aaNormal,true);
 assert.equal(blackOnWhite.aaaNormal,true);
 const low=calculateBrandContrast("#777777","#ffffff");
 assert.equal(low.aaNormal,false);
 assert.equal(low.aaLarge,true);
 assert.throws(()=>calculateBrandContrast("red","#ffffff"),/hexadecimal/);
});
