const finite = Number.isFinite;
const positive = (value, name, { zero = false } = {}) => {
  if (!finite(value) || (zero ? value < 0 : value <= 0)) {
    throw new RangeError(name + " must be " + (zero ? "non-negative" : "positive") + " and finite.");
  }
};
const UNITS = {
  length: { m: 1, cm: 0.01, mm: 0.001, km: 1000 },
  mass: { kg: 1, g: 0.001, mg: 1e-6 },
  volume: { "m3": 1, L: 0.001, mL: 1e-6 },
  pressure: { Pa: 1, kPa: 1000, bar: 100000, atm: 101325 },
  energy: { J: 1, kJ: 1000, Wh: 3600, kWh: 3600000 }
};
export function convertScienceUnit({ value, category, from, to } = {}) {
  if (!finite(value)) throw new RangeError("Value must be finite.");
  if (category === "temperature") {
    const toKelvin = (n, unit) => unit === "C" ? n + 273.15 : n;
    const fromKelvin = (n, unit) => unit === "C" ? n - 273.15 : n;
    if (!["C", "K"].includes(from) || !["C", "K"].includes(to)) throw new RangeError("Unsupported temperature unit.");
    const kelvin = toKelvin(value, from);
    if (kelvin < 0) throw new RangeError("Temperature cannot be below absolute zero.");
    return { value, category, from, to, convertedValue: fromKelvin(kelvin, to) };
  }
  const units = UNITS[category];
  if (!units || !(from in units) || !(to in units)) throw new RangeError("Unsupported unit or incompatible unit category.");
  return { value, category, from, to, convertedValue: value * units[from] / units[to] };
}
export function calculateMolarity({ moles, volumeLiters } = {}) {
  positive(moles, "Amount of substance", { zero: true });
  positive(volumeLiters, "Solution volume");
  return { moles, volumeLiters, molarityMolPerLiter: moles / volumeLiters };
}
export function calculateDilution({ stockMolarity, targetMolarity, finalVolumeLiters } = {}) {
  positive(stockMolarity, "Stock concentration");
  positive(targetMolarity, "Target concentration");
  positive(finalVolumeLiters, "Final volume");
  if (targetMolarity > stockMolarity) throw new RangeError("Target concentration cannot exceed stock concentration for dilution.");
  const stockVolumeLiters = targetMolarity * finalVolumeLiters / stockMolarity;
  return { stockMolarity, targetMolarity, finalVolumeLiters, stockVolumeLiters, solventVolumeLiters: finalVolumeLiters - stockVolumeLiters };
}
export function calculateIdealGas({ pressurePa, volumeM3, temperatureK } = {}) {
  positive(pressurePa, "Pressure");
  positive(volumeM3, "Volume");
  positive(temperatureK, "Absolute temperature");
  const gasConstant = 8.31446261815324;
  return { pressurePa, volumeM3, temperatureK, gasConstantJPerMolK: gasConstant, amountMol: pressurePa * volumeM3 / (gasConstant * temperatureK) };
}
export function fitLinearModel({ xValues, yValues } = {}) {
  if (!Array.isArray(xValues) || !Array.isArray(yValues) || xValues.length < 2 || xValues.length !== yValues.length || !xValues.every(finite) || !yValues.every(finite)) {
    throw new RangeError("Provide at least two paired finite x and y values.");
  }
  const n = xValues.length;
  const meanX = xValues.reduce((a, b) => a + b, 0) / n;
  const meanY = yValues.reduce((a, b) => a + b, 0) / n;
  const sxx = xValues.reduce((sum, x) => sum + (x - meanX) ** 2, 0);
  if (sxx === 0) throw new RangeError("x values must contain variation.");
  const slope = xValues.reduce((sum, x, i) => sum + (x - meanX) * (yValues[i] - meanY), 0) / sxx;
  const intercept = meanY - slope * meanX;
  const residualSumSquares = yValues.reduce((sum, y, i) => sum + (y - (intercept + slope * xValues[i])) ** 2, 0);
  const totalSumSquares = yValues.reduce((sum, y) => sum + (y - meanY) ** 2, 0);
  const rSquared = totalSumSquares === 0 ? (residualSumSquares === 0 ? 1 : 0) : 1 - residualSumSquares / totalSumSquares;
  return { sampleCount: n, slope, intercept, rSquared, residualSumSquares };
}
