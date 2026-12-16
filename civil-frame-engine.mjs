const finite = Number.isFinite;

function positive(value, name) {
  if (!finite(value) || value <= 0) throw new RangeError(name + " must be positive and finite.");
}

function solveLinearSystem(matrix, vector) {
  const n = vector.length;
  const a = matrix.map((row, i) => [...row, vector[i]]);
  const scale = Math.max(1, ...matrix.flat().map(Math.abs));
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let row = col + 1; row < n; row++) {
      if (Math.abs(a[row][col]) > Math.abs(a[pivot][col])) pivot = row;
    }
    if (Math.abs(a[pivot][col]) <= scale * 1e-12) {
      throw new Error("The frame stiffness matrix is singular: check supports, member connectivity and structural stability.");
    }
    [a[col], a[pivot]] = [a[pivot], a[col]];
    const divisor = a[col][col];
    for (let j = col; j <= n; j++) a[col][j] /= divisor;
    for (let row = 0; row < n; row++) {
      if (row === col) continue;
      const factor = a[row][col];
      if (!factor) continue;
      for (let j = col; j <= n; j++) a[row][j] -= factor * a[col][j];
    }
  }
  return a.map(row => row[n]);
}

function transposeMultiply(transform, vector) {
  return transform[0].map((_, column) =>
    transform.reduce((sum, row, index) => sum + row[column] * vector[index], 0)
  );
}

function multiply(matrix, vector) {
  return matrix.map(row => row.reduce((sum, value, index) => sum + value * vector[index], 0));
}

function frameElementStiffness(E, A, I, length) {
  const axial = E * A / length;
  const b = 12 * E * I / (length ** 3);
  const c = 6 * E * I / (length ** 2);
  const d = 4 * E * I / length;
  const e = 2 * E * I / length;
  return [
    [axial, 0, 0, -axial, 0, 0],
    [0, b, c, 0, -b, c],
    [0, c, d, 0, -c, e],
    [-axial, 0, 0, axial, 0, 0],
    [0, -b, -c, 0, b, -c],
    [0, c, e, 0, -c, d]
  ];
}

function frameTransform(c, s) {
  const T = Array.from({ length: 6 }, () => Array(6).fill(0));
  for (const offset of [0, 3]) {
    T[offset][offset] = c;
    T[offset][offset + 1] = s;
    T[offset + 1][offset] = -s;
    T[offset + 1][offset + 1] = c;
    T[offset + 2][offset + 2] = 1;
  }
  return T;
}

/**
 * Linear-elastic 2D frame analysis using Euler-Bernoulli frame elements
 * and the direct stiffness method. Positive distributed load acts along
 * each member's local +Y axis; nodal loads use global X/Y axes.
 */
export function solvePlanarFrame(model) {
  if (!model || !Array.isArray(model.nodes) || !Array.isArray(model.members) ||
      model.nodes.length < 2 || model.members.length < 1) {
    throw new TypeError("A frame requires at least two nodes and one member.");
  }
  if (model.nodes.length > 60 || model.members.length > 120) {
    throw new RangeError("The educational frame solver is limited to 60 nodes and 120 members per model.");
  }

  const nodes = model.nodes;
  const members = model.members;
  const nodeIndex = new Map();
  const nodeIds = new Set();
  const memberIds = new Set();

  nodes.forEach((node, index) => {
    if (!node || typeof node.id !== "string" || !node.id || nodeIds.has(node.id)) {
      throw new TypeError("Node IDs must be unique non-empty strings.");
    }
    nodeIds.add(node.id);
    nodeIndex.set(node.id, index);
    if (!finite(node.x) || !finite(node.y)) throw new TypeError("Node coordinates must be finite.");
    for (const key of ["supportX", "supportY", "supportRz"]) {
      if (node[key] !== undefined && typeof node[key] !== "boolean") {
        throw new TypeError(key + " must be boolean.");
      }
    }
    for (const key of ["fxKN", "fyKN", "mzKNm"]) {
      if (node[key] !== undefined && !finite(node[key])) throw new TypeError(key + " must be finite.");
    }
  });

  const dofCount = nodes.length * 3;
  const K = Array.from({ length: dofCount }, () => Array(dofCount).fill(0));
  const F = Array(dofCount).fill(0);
  nodes.forEach((node, index) => {
    F[index * 3] = (node.fxKN || 0) * 1000;
    F[index * 3 + 1] = (node.fyKN || 0) * 1000;
    F[index * 3 + 2] = (node.mzKNm || 0) * 1000;
  });

  const elements = [];
  for (const member of members) {
    if (!member || typeof member.id !== "string" || !member.id || memberIds.has(member.id)) {
      throw new TypeError("Member IDs must be unique non-empty strings.");
    }
    memberIds.add(member.id);
    const startIndex = nodeIndex.get(member.startNodeId);
    const endIndex = nodeIndex.get(member.endNodeId);
    if (startIndex === undefined || endIndex === undefined || startIndex === endIndex) {
      throw new RangeError("Each frame member must connect two different existing nodes.");
    }
    const start = nodes[startIndex];
    const end = nodes[endIndex];
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const length = Math.hypot(dx, dy);
    positive(length, "Member length");

    const areaMm2 = member.areaMm2 ?? 5000;
    const inertiaMm4 = member.inertiaMm4 ?? 8e8;
    const elasticModulusGPa = member.elasticModulusGPa ?? 200;
    const uniformLoadKNPerM = member.uniformLoadKNPerM ?? 0;
    positive(areaMm2, "Member area");
    positive(inertiaMm4, "Second moment of area");
    positive(elasticModulusGPa, "Elastic modulus");
    if (!finite(uniformLoadKNPerM)) throw new RangeError("Member uniform load must be finite.");

    const E = elasticModulusGPa * 1e9;
    const A = areaMm2 * 1e-6;
    const I = inertiaMm4 * 1e-12;
    const c = dx / length;
    const s = dy / length;
    const localK = frameElementStiffness(E, A, I, length);
    const T = frameTransform(c, s);
    const globalK = Array.from({ length: 6 }, () => Array(6).fill(0));
    for (let row = 0; row < 6; row++) {
      for (let column = 0; column < 6; column++) {
        for (let a = 0; a < 6; a++) {
          for (let b = 0; b < 6; b++) {
            globalK[row][column] += T[a][row] * localK[a][b] * T[b][column];
          }
        }
      }
    }

    const q = uniformLoadKNPerM * 1000;
    const localLoad = [0, q * length / 2, q * length * length / 12, 0,
      q * length / 2, -q * length * length / 12];
    const globalLoad = transposeMultiply(T, localLoad);
    const dofs = [3 * startIndex, 3 * startIndex + 1, 3 * startIndex + 2,
      3 * endIndex, 3 * endIndex + 1, 3 * endIndex + 2];

    for (let row = 0; row < 6; row++) {
      F[dofs[row]] += globalLoad[row];
      for (let column = 0; column < 6; column++) {
        K[dofs[row]][dofs[column]] += globalK[row][column];
      }
    }

    elements.push({
      id: member.id,
      startNodeId: start.id,
      endNodeId: end.id,
      lengthM: length,
      areaMm2,
      inertiaMm4,
      elasticModulusGPa,
      uniformLoadKNPerM,
      localK,
      T,
      localLoad,
      dofs
    });
  }

  const fixed = [];
  nodes.forEach((node, index) => {
    if (node.supportX) fixed.push(3 * index);
    if (node.supportY) fixed.push(3 * index + 1);
    if (node.supportRz) fixed.push(3 * index + 2);
  });
  if (!fixed.length) throw new Error("At least one support restraint is required.");

  const fixedSet = new Set(fixed);
  const free = Array.from({ length: dofCount }, (_, index) => index).filter(index => !fixedSet.has(index));
  if (!free.length) throw new Error("The model has no free degrees of freedom.");

  const reducedK = free.map(row => free.map(column => K[row][column]));
  const reducedF = free.map(dof => F[dof]);
  const solved = solveLinearSystem(reducedK, reducedF);
  const displacement = Array(dofCount).fill(0);
  free.forEach((dof, index) => { displacement[dof] = solved[index]; });

  const residual = K.map((row, index) =>
    row.reduce((sum, value, column) => sum + value * displacement[column], 0) - F[index]
  );
  const reactions = nodes.map((node, index) => ({
    nodeId: node.id,
    rxKN: node.supportX ? residual[3 * index] / 1000 : 0,
    ryKN: node.supportY ? residual[3 * index + 1] / 1000 : 0,
    mzKNm: node.supportRz ? residual[3 * index + 2] / 1000 : 0
  })).filter(item => item.rxKN !== 0 || item.ryKN !== 0 || item.mzKNm !== 0);

  const nodalDisplacements = nodes.map((node, index) => ({
    nodeId: node.id,
    dxMm: displacement[3 * index] * 1000,
    dyMm: displacement[3 * index + 1] * 1000,
    rotationRad: displacement[3 * index + 2],
    magnitudeMm: Math.hypot(displacement[3 * index], displacement[3 * index + 1]) * 1000
  }));

  const memberEndForces = elements.map(element => {
    const globalDisplacements = element.dofs.map(dof => displacement[dof]);
    const localDisplacements = multiply(element.T, globalDisplacements);
    const localForces = multiply(element.localK, localDisplacements)
      .map((value, index) => value - element.localLoad[index]);
    return {
      id: element.id,
      startNodeId: element.startNodeId,
      endNodeId: element.endNodeId,
      axialStartKN: localForces[0] / 1000,
      shearStartKN: localForces[1] / 1000,
      momentStartKNm: localForces[2] / 1000,
      axialEndKN: localForces[3] / 1000,
      shearEndKN: localForces[4] / 1000,
      momentEndKNm: localForces[5] / 1000
    };
  });

  const externalMoment = nodes.reduce((sum, node, index) =>
    sum + node.x * F[index * 3 + 1] - node.y * F[index * 3] + F[index * 3 + 2], 0);
  const reactionMoment = nodes.reduce((sum, node, index) =>
    sum + node.x * residual[index * 3 + 1] - node.y * residual[index * 3] + residual[index * 3 + 2], 0);

  return {
    method: "2D linear-elastic Euler-Bernoulli frame direct stiffness method",
    units: { force: "kN", moment: "kN·m", displacement: "mm", rotation: "rad" },
    reactions,
    nodalDisplacements,
    memberEndForces,
    maxDisplacementMm: Math.max(...nodalDisplacements.map(item => item.magnitudeMm)),
    equilibriumResidualKN: {
      x: (F.filter((_, index) => index % 3 === 0).reduce((a, b) => a + b, 0) +
        residual.filter((_, index) => index % 3 === 0).reduce((a, b) => a + b, 0)) / 1000,
      y: (F.filter((_, index) => index % 3 === 1).reduce((a, b) => a + b, 0) +
        residual.filter((_, index) => index % 3 === 1).reduce((a, b) => a + b, 0)) / 1000,
      momentKNm: (externalMoment + reactionMoment) / 1000
    },
    limitations: "Educational 2D linear-elastic frame analysis using Euler-Bernoulli members, rigid joints and small displacements. No buckling, plasticity, second-order/P-Delta effects, releases, settlement, design-code checks, load combinations or member resistance checks. Not for construction approval."
  };
}
