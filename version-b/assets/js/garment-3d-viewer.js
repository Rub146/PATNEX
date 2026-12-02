(() => {
  let THREE;
  let OrbitControls;
  let initializationStarted = false;
  const appearanceKey = 'patnex-3d-preview-v3';
  const defaults = { garment: 'shirt', fabric: 'ripstop', color: '#6d7862', finish: 'matte', camo: true };
  const colors = {
    '#514a36': 'Olive field · 04',
    '#292b2a': 'Black olive · 02',
    '#8b6f56': 'Desert tan · 07',
    '#6d7862': 'Sage green · 09'
  };
  const fabrics = {
    cotton: { name: 'Cotton twill', weight: '320 gsm', texture: 'Diagonal twill', roughness: .84, bump: .014 },
    ripstop: { name: 'Ripstop (Military)', weight: '220 gsm', texture: 'Ripstop (grid)', roughness: .88, bump: .008 },
    canvas: { name: 'Canvas', weight: '410 gsm', texture: 'Plain weave', roughness: .94, bump: .018 },
    wool: { name: 'Wool blend', weight: '360 gsm', texture: 'Soft brushed', roughness: .78, bump: .01 }
  };
  const garments = {
    shirt: {
      title: 'Military shirt',
      detailsTitle: 'FAB FIELD SHIRT',
      description: 'Standalone Fab shirt mesh · no body mesh',
      hardware: 'Not specified in the GLB',
      details: ['Long-sleeve shirt mesh with collar', 'Front closure and two chest pockets', 'Neutral base material; no embedded textures', 'Displayed without the separate human body mesh'],
      saudiDetails: ['Standalone shirt mesh from the Fab listing', 'Human body mesh excluded from the viewer', 'No camouflage or texture maps embedded', 'Not verified against Saudi military specifications']
    },
    trousers: {
      title: 'Field trousers',
      detailsTitle: 'FIELD TROUSERS',
      description: 'Separate utility trouser concept',
      hardware: 'Zipper fly + metal snap',
      details: ['Waistband with belt loops and fly', 'Side seams and reinforced knee panels', 'Paired thigh cargo pockets', 'Shaped legs with finished hems'],
      saudiDetails: ['Saudi-inspired desert camouflage (illustrative)', 'Reinforced waistband and belt loops', 'Paired thigh utility pockets', 'Reinforced knee panels', 'Fly closure and field hardware', 'Finished leg seams and hems', 'No service-specific insignia']
    },
    vest: {
      title: 'Load-bearing vest',
      detailsTitle: 'VEST',
      description: 'Separate vest shell concept',
      hardware: 'Webbing + hook-and-loop',
      details: ['Independent sleeveless vest shell', 'Shoulder straps and side adjustment tabs', 'Front utility pockets and closure', 'Reinforced webbing attachment areas'],
      saudiDetails: ['Saudi-inspired desert camouflage (illustrative)', 'Independent sleeveless equipment shell', 'Shoulder straps and side adjustment tabs', 'Modular front utility pouches', 'Hook-and-loop and closure hardware', 'Reinforced webbing attachment areas', 'No service-specific insignia']
    }
  };

  const loadAppearance = () => {
    const active = window.PATNEX_PROJECTS?.activeProject?.();
    const savedProjectAppearance = active?.data?.[appearanceKey];
    if (savedProjectAppearance) return { ...defaults, ...savedProjectAppearance };
    try {
      const saved = JSON.parse(localStorage.getItem(appearanceKey) || 'null');
      return saved ? { ...defaults, ...saved } : { ...defaults };
    } catch (exception) {
      console.warn('Saved 3D appearance could not be read; using the default concept appearance.', exception);
      return { ...defaults };
    }
  };

  const saveAppearance = appearance => {
    try {
      localStorage.setItem(appearanceKey, JSON.stringify(appearance));
      const active = window.PATNEX_PROJECTS?.activeProject?.();
      if (active) {
        active.data ||= {};
        active.data[appearanceKey] = { ...appearance };
        window.PATNEX_PROJECTS.saveActiveProject();
      }
    } catch (exception) {
      console.error('The 3D appearance changed but could not be saved.', exception);
    }
  };

  const createCamoTexture = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas 2D is unavailable for the camouflage material.');
    context.fillStyle = '#c6b08e';
    context.fillRect(0, 0, 512, 512);
    const palette = [
      { color: '#d5c39f', count: 70, radiusX: [12, 36], radiusY: [8, 22] },
      { color: '#c3ab84', count: 105, radiusX: [10, 29], radiusY: [6, 19] },
      { color: '#a48662', count: 126, radiusX: [8, 25], radiusY: [5, 16] },
      { color: '#7e674b', count: 88, radiusX: [6, 19], radiusY: [4, 13] },
      { color: '#62614b', count: 42, radiusX: [5, 13], radiusY: [3, 9] }
    ];
    let seed = 41;
    const random = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const drawPatch = (centerX, centerY, radiusX, radiusY, color) => {
      const rotation = random() * Math.PI;
      const points = Array.from({ length: 14 }, (_, index) => {
        const angle = (index / 14) * Math.PI * 2;
        const radius = .72 + random() * .48;
        const cosine = Math.cos(angle + rotation);
        const sine = Math.sin(angle + rotation);
        return [
          centerX + cosine * radiusX * radius,
          centerY + sine * radiusY * radius
        ];
      });
      [-512, 0, 512].forEach(offsetX => {
        [-512, 0, 512].forEach(offsetY => {
          if (
            centerX + offsetX + radiusX < 0 ||
            centerX + offsetX - radiusX > 512 ||
            centerY + offsetY + radiusY < 0 ||
            centerY + offsetY - radiusY > 512
          ) return;
          context.beginPath();
          const first = points[0];
          const last = points[points.length - 1];
          context.moveTo(points[0][0] + offsetX, points[0][1] + offsetY);
          points.slice(1).forEach(point => context.lineTo(point[0] + offsetX, point[1] + offsetY));
          context.closePath();
          context.fillStyle = color;
          context.fill();
        });
      });
    };
    palette.forEach(layer => {
      for (let patch = 0; patch < layer.count; patch++) {
        drawPatch(
          random() * 512,
          random() * 512,
          layer.radiusX[0] + random() * (layer.radiusX[1] - layer.radiusX[0]),
          layer.radiusY[0] + random() * (layer.radiusY[1] - layer.radiusY[0]),
          layer.color
        );
      }
    });
    context.globalAlpha = .12;
    for (let speck = 0; speck < 2600; speck++) {
      context.fillStyle = random() > .5 ? '#f0e2c6' : '#655944';
      context.beginPath();
      context.ellipse(
        random() * 512,
        random() * 512,
        .35 + random() * 1.2,
        .35 + random() * .8,
        random() * Math.PI,
        0,
        Math.PI * 2
      );
      context.fill();
    }
    context.globalAlpha = 1;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(2.5, 2.5);
    texture.anisotropy = 8;
    return texture;
  };

  const createWeaveTexture = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas 2D is unavailable for the fabric weave.');
    context.fillStyle = '#e8e4d7';
    context.fillRect(0, 0, 128, 128);
    context.strokeStyle = '#c9c4b5';
    context.lineWidth = 1;
    for (let coordinate = 0; coordinate < 128; coordinate += 4) {
      context.beginPath();
      context.moveTo(0, coordinate);
      context.lineTo(128, coordinate + (coordinate % 8 ? 1 : -1));
      context.moveTo(coordinate, 0);
      context.lineTo(coordinate + (coordinate % 8 ? 1 : -1), 128);
      context.stroke();
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(5, 5);
    texture.anisotropy = 8;
    return texture;
  };

  const createRingGeometry = (rings, radialSegments = 36) => {
    const positions = [];
    const uvs = [];
    const indices = [];
    const samplesPerRing = 8;
    const sampledRings = [];
    for (let ringIndex = 0; ringIndex < rings.length - 1; ringIndex++) {
      const previous = rings[Math.max(0, ringIndex - 1)];
      const start = rings[ringIndex];
      const end = rings[ringIndex + 1];
      const next = rings[Math.min(rings.length - 1, ringIndex + 2)];
      for (let sample = 0; sample < samplesPerRing; sample++) {
        const progress = sample / samplesPerRing;
        const interpolate = key => .5 * (
          2 * start[key] +
          (-previous[key] + end[key]) * progress +
          (2 * previous[key] - 5 * start[key] + 4 * end[key] - next[key]) * progress ** 2 +
          (-previous[key] + 3 * start[key] - 3 * end[key] + next[key]) * progress ** 3
        );
        sampledRings.push({
          y: start.y + (end.y - start.y) * progress,
          width: interpolate('width'),
          depth: interpolate('depth')
        });
      }
    }
    sampledRings.push(rings[rings.length - 1]);
    sampledRings.forEach((ring, ringIndex) => {
      for (let segment = 0; segment <= radialSegments; segment++) {
        const angle = segment / radialSegments * Math.PI * 2;
        const cosine = Math.cos(angle);
        const sine = Math.sin(angle);
        const folds = 1 +
          Math.sin(ring.y * 17 + angle * 2.8) * .009 +
          Math.sin(ring.y * 29 - angle * 4.1) * .004;
        positions.push(
          Math.sign(cosine) * Math.pow(Math.abs(cosine), .92) * ring.width * folds,
          ring.y,
          Math.sign(sine) * Math.pow(Math.abs(sine), .96) * ring.depth * folds
        );
        uvs.push(segment / radialSegments, ringIndex / (sampledRings.length - 1));
      }
    });
    for (let ring = 0; ring < sampledRings.length - 1; ring++) {
      for (let segment = 0; segment < radialSegments; segment++) {
        const a = ring * (radialSegments + 1) + segment;
        const b = a + radialSegments + 1;
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
  };

  const createSleeveGeometry = (points, radiusX, radiusY, segments = 28, radialSegments = 20) => {
    const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
    const positions = [];
    const uvs = [];
    const indices = [];
    for (let segment = 0; segment <= segments; segment++) {
      const progress = segment / segments;
      const center = curve.getPointAt(progress);
      const tangent = curve.getTangentAt(progress).normalize();
      let side = new THREE.Vector3(0, 0, 1).cross(tangent).normalize();
      if (side.lengthSq() < .01) side = new THREE.Vector3(1, 0, 0);
      const radial = tangent.clone().cross(side).normalize();
      for (let edge = 0; edge <= radialSegments; edge++) {
        const angle = edge / radialSegments * Math.PI * 2;
        const elbowGather = Math.exp(-Math.pow((progress - .68) / .12, 2));
        const fold = 1 +
          Math.sin(progress * Math.PI * 12 + angle * 2.4) * .018 +
          Math.sin(progress * Math.PI * 25 - angle * 3.6) * .009 +
          Math.sin(angle * 5 + progress * 19) * elbowGather * .025;
        const position = center.clone()
          .addScaledVector(side, Math.cos(angle) * radiusX(progress) * fold)
          .addScaledVector(radial, Math.sin(angle) * radiusY(progress) * fold);
        positions.push(position.x, position.y, position.z);
        uvs.push(edge / radialSegments, progress);
      }
    }
    for (let segment = 0; segment < segments; segment++) {
      for (let edge = 0; edge < radialSegments; edge++) {
        const a = segment * (radialSegments + 1) + edge;
        const b = a + radialSegments + 1;
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
  };

  const createPanelGeometry = (points, depth = .06) => {
    const shape = new THREE.Shape();
    const cornerRadius = Math.min(.035, ...points.map((point, index) => {
      const next = points[(index + 1) % points.length];
      return Math.hypot(next[0] - point[0], next[1] - point[1]) * .24;
    }));
    const rounded = points.map((point, index) => {
      const previous = points[(index - 1 + points.length) % points.length];
      const next = points[(index + 1) % points.length];
      const towardPrevious = Math.hypot(previous[0] - point[0], previous[1] - point[1]);
      const towardNext = Math.hypot(next[0] - point[0], next[1] - point[1]);
      const entry = [
        point[0] + (previous[0] - point[0]) / towardPrevious * cornerRadius,
        point[1] + (previous[1] - point[1]) / towardPrevious * cornerRadius
      ];
      const exit = [
        point[0] + (next[0] - point[0]) / towardNext * cornerRadius,
        point[1] + (next[1] - point[1]) / towardNext * cornerRadius
      ];
      return { point, entry, exit };
    });
    shape.moveTo(...rounded[0].entry);
    rounded.forEach((corner, index) => {
      shape.quadraticCurveTo(...corner.point, ...corner.exit);
      shape.lineTo(...rounded[(index + 1) % rounded.length].entry);
    });
    shape.closePath();
    return new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelSegments: 3,
      bevelSize: .008,
      bevelThickness: .008,
      curveSegments: 12
    });
  };

  const createGridGeometry = (uSegments, vSegments, pointAt, reverse = false) => {
    const positions = [];
    const uvs = [];
    const indices = [];
    for (let v = 0; v <= vSegments; v++) {
      for (let u = 0; u <= uSegments; u++) {
        const uProgress = u / uSegments;
        const vProgress = v / vSegments;
        const point = pointAt(uProgress, vProgress);
        positions.push(...point);
        uvs.push(uProgress, vProgress);
      }
    }
    for (let v = 0; v < vSegments; v++) {
      for (let u = 0; u < uSegments; u++) {
        const a = v * (uSegments + 1) + u;
        const b = a + uSegments + 1;
        if (reverse) indices.push(a, b, a + 1, a + 1, b, b + 1);
        else indices.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
  };

  const createTextPatchMaterial = label => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 192;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas 2D is unavailable for garment label patches.');
    context.fillStyle = '#64644f';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.strokeStyle = '#7b7b63';
    context.lineWidth = 3;
    for (let y = 8; y < canvas.height; y += 12) {
      context.beginPath();
      context.moveTo(0, y);
      context.lineTo(canvas.width, y + 3);
      context.stroke();
    }
    if (label) {
      context.fillStyle = '#d2c8a9';
      context.font = 'bold 42px Arial, sans-serif';
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText(label, canvas.width / 2, canvas.height / 2);
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    return new THREE.MeshStandardMaterial({ map: texture, roughness: .96, side: THREE.DoubleSide });
  };

  const createSaudiFlagMaterial = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 320;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas 2D is unavailable for the flag concept patch.');
    context.fillStyle = '#075d3c';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.strokeStyle = '#f3f1e7';
    context.fillStyle = '#f3f1e7';
    context.lineWidth = 15;
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.beginPath();
    context.moveTo(256, 221);
    context.lineTo(256, 111);
    context.moveTo(256, 117);
    context.quadraticCurveTo(199, 98, 167, 70);
    context.quadraticCurveTo(213, 78, 249, 112);
    context.moveTo(256, 117);
    context.quadraticCurveTo(220, 68, 208, 43);
    context.quadraticCurveTo(240, 65, 256, 111);
    context.moveTo(256, 117);
    context.quadraticCurveTo(292, 68, 304, 43);
    context.quadraticCurveTo(272, 65, 256, 111);
    context.moveTo(256, 117);
    context.quadraticCurveTo(313, 98, 345, 70);
    context.quadraticCurveTo(299, 78, 263, 112);
    context.moveTo(256, 117);
    context.quadraticCurveTo(174, 109, 145, 94);
    context.moveTo(256, 117);
    context.quadraticCurveTo(338, 109, 367, 94);
    context.moveTo(108, 254);
    context.quadraticCurveTo(220, 274, 404, 239);
    context.lineTo(423, 230);
    context.moveTo(404, 239);
    context.lineTo(389, 258);
    context.moveTo(108, 239);
    context.quadraticCurveTo(220, 219, 404, 254);
    context.lineTo(423, 263);
    context.moveTo(108, 239);
    context.lineTo(91, 230);
    context.moveTo(108, 254);
    context.lineTo(91, 263);
    context.stroke();
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    return new THREE.MeshStandardMaterial({ map: texture, roughness: .9, side: THREE.DoubleSide });
  };

  const createTailoredFieldShirt = (shellMaterial, trimMaterial, stitchMaterial, fastenerMaterial, nameMaterial, unitMaterial, flagMaterial) => {
    const shirt = new THREE.Group();
    shirt.name = 'Standalone tailored field shirt concept';
    const collarInteriorMaterial = trimMaterial.clone();
    collarInteriorMaterial.map = null;
    collarInteriorMaterial.color.set(0x39362e);
    collarInteriorMaterial.roughness = .96;
    const bodyProfile = [
      { y: -1.48, width: .80, depth: .34 },
      { y: -1.34, width: .86, depth: .37 },
      { y: -1.08, width: .82, depth: .38 },
      { y: -.72, width: .79, depth: .40 },
      { y: -.30, width: .84, depth: .42 },
      { y: .14, width: .91, depth: .43 },
      { y: .53, width: .99, depth: .41 },
      { y: .78, width: .96, depth: .37 },
      { y: .98, width: .83, depth: .31 },
      { y: 1.12, width: .68, depth: .27 }
    ];
    const minY = bodyProfile[0].y;
    const maxY = bodyProfile[bodyProfile.length - 1].y;
    const profileAt = y => {
      const clampedY = THREE.MathUtils.clamp(y, minY, maxY);
      let section = 0;
      while (section < bodyProfile.length - 2 && clampedY > bodyProfile[section + 1].y) section++;
      const start = bodyProfile[section];
      const end = bodyProfile[section + 1];
      const progress = (clampedY - start.y) / (end.y - start.y);
      return {
        width: THREE.MathUtils.lerp(start.width, end.width, progress),
        depth: THREE.MathUtils.lerp(start.depth, end.depth, progress)
      };
    };
    const frontDepthAt = (x, y) => {
      const profile = profileAt(y);
      const normalizedX = Math.min(.985, Math.abs(x) / profile.width);
      return profile.depth * Math.sqrt(Math.max(.03, 1 - normalizedX * normalizedX));
    };
    const addMesh = (geometry, material, name) => {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.name = name;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      shirt.add(mesh);
      return mesh;
    };
    const addSeam = (points, radius = .006, closed = false, name = 'Tailored topstitch') => {
      const curve = new THREE.CatmullRomCurve3(
        points.map(point => new THREE.Vector3(...point)),
        closed,
        'centripetal'
      );
      addMesh(new THREE.TubeGeometry(curve, Math.max(24, points.length * 10), radius, 6, closed), stitchMaterial, name);
    };
    const addPatch = (name, centerX, centerY, width, height, material, zOffset = .025, bulge = .012) => {
      const geometry = createGridGeometry(20, 16, (u, v) => {
        const x = centerX + (u - .5) * width;
        const y = centerY + (v - .5) * height;
        const clothLift = Math.sin(Math.PI * u) * Math.sin(Math.PI * v) * bulge;
        return [x, y, frontDepthAt(x, y) + zOffset + clothLift];
      });
      addMesh(geometry, material, name);
      return { centerX, centerY, width, height };
    };
    const stitchPatch = (patch, name) => {
      const halfWidth = patch.width * .47;
      const halfHeight = patch.height * .45;
      const points = [
        [patch.centerX - halfWidth, patch.centerY - halfHeight],
        [patch.centerX + halfWidth, patch.centerY - halfHeight],
        [patch.centerX + halfWidth, patch.centerY + halfHeight],
        [patch.centerX - halfWidth, patch.centerY + halfHeight]
      ].map(([x, y]) => [x, y, frontDepthAt(x, y) + .044]);
      addSeam(points, .0045, true, name);
    };

    [true, false].forEach(front => {
      const geometry = createGridGeometry(112, 128, (uProgress, vProgress) => {
        const u = uProgress * 2 - 1;
        const y = minY + vProgress * (maxY - minY);
        const profile = profileAt(y);
        const x = u * profile.width;
        const crossSection = Math.sqrt(Math.max(.012, 1 - u * u));
        const neckBlend = THREE.MathUtils.smoothstep(vProgress, .88, 1);
        const necklineDip = (front ? .20 : .075) * neckBlend * Math.max(0, 1 - Math.abs(u) / .34);
        const gatherAtHem = Math.exp(-Math.pow((vProgress - .07) / .07, 2)) * Math.sin(u * 46) * .021;
        const waistDrape = Math.exp(-Math.pow((vProgress - .39) / .15, 2)) * Math.sin(u * 18 + vProgress * 9) * .032;
        const shoulderDrape = Math.exp(-Math.pow((vProgress - .82) / .1, 2)) * Math.sin(u * 21 - vProgress * 7) * .024;
        const longFold = Math.sin(vProgress * 44 + Math.abs(u) * 13) * .014 * Math.sin(Math.PI * vProgress);
        const fold = gatherAtHem + waistDrape + shoulderDrape + longFold;
        const side = front ? 1 : -1;
        const z = side * (profile.depth * crossSection + fold);
        return [x, y - necklineDip, z];
      }, !front);
      addMesh(geometry, shellMaterial, front ? 'Front shirt shell panel' : 'Back shirt shell panel');
    });

    [-1, 1].forEach(side => {
      const sideSeam = [];
      for (let segment = 0; segment <= 24; segment++) {
        const y = THREE.MathUtils.lerp(minY + .04, maxY - .03, segment / 24);
        sideSeam.push([side * profileAt(y).width, y, .008]);
      }
      addSeam(sideSeam, .006, false, 'Side seam');

      const shoulderSeam = [];
      for (let segment = 0; segment <= 12; segment++) {
        const progress = segment / 12;
        const x = side * THREE.MathUtils.lerp(.34, .84, progress);
        const y = THREE.MathUtils.lerp(1.05, .77, progress);
        shoulderSeam.push([x, y, frontDepthAt(x, y) + .012]);
      }
      addSeam(shoulderSeam, .005, false, 'Shoulder seam');

      const sleevePath = [
        new THREE.Vector3(side * .58, .76, 0),
        new THREE.Vector3(side * .89, .78, .015),
        new THREE.Vector3(side * 1.15, .55, .025),
        new THREE.Vector3(side * 1.29, .20, .04),
        new THREE.Vector3(side * 1.34, -.08, .035),
        new THREE.Vector3(side * 1.27, -.36, .02),
        new THREE.Vector3(side * 1.32, -.72, 0),
        new THREE.Vector3(side * 1.40, -1.08, -.015),
        new THREE.Vector3(side * 1.40, -1.18, -.015)
      ];
      const sleeveRadiusX = progress => .225 - .06 * progress + .014 * Math.sin(progress * Math.PI);
      const sleeveRadiusY = progress => .245 - .07 * progress + .014 * Math.sin(progress * Math.PI);
      addMesh(
        createSleeveGeometry(sleevePath, sleeveRadiusX, sleeveRadiusY, 64, 32),
        shellMaterial,
        'Shaped long sleeve'
      );
      addMesh(createSleeveGeometry([
        new THREE.Vector3(side * 1.34, -.98, -.005),
        new THREE.Vector3(side * 1.39, -1.10, -.01),
        new THREE.Vector3(side * 1.40, -1.21, -.015)
      ], () => .16, () => .17, 16, 28), trimMaterial, 'Tailored sleeve cuff');

      const epaulette = addPatch(
        'Shoulder epaulette',
        side * .72,
        1.00,
        .48,
        .12,
        trimMaterial,
        .055,
        .008
      );
      stitchPatch(epaulette, 'Epaulette stitching');

      const sleevePocket = {
        centerX: side * 1.18,
        centerY: .19,
        width: .27,
        height: .34
      };
      const sleevePocketGeometry = createGridGeometry(18, 14, (u, v) => [
        side * (1.18 + (u - .5) * sleevePocket.width),
        sleevePocket.centerY + (v - .5) * sleevePocket.height,
        .285 + Math.sin(Math.PI * u) * Math.sin(Math.PI * v) * .014
      ]);
      addMesh(sleevePocketGeometry, shellMaterial, 'Sleeve utility pocket');
      const sleeveFlap = createGridGeometry(18, 8, (u, v) => [
        side * (1.18 + (u - .5) * sleevePocket.width * (1 - .1 * v)),
        .33 + v * .095,
        .315 + Math.sin(Math.PI * u) * Math.sin(Math.PI * v) * .01
      ]);
      addMesh(sleeveFlap, trimMaterial, 'Sleeve pocket flap');
      const sleeveStitch = [
        [side * 1.05, .02, .29], [side * 1.31, .02, .29],
        [side * 1.31, .36, .29], [side * 1.05, .36, .29]
      ];
      addSeam(sleeveStitch, .0045, true, 'Sleeve pocket stitching');

      if (side === -1) {
        const flagGeometry = createGridGeometry(18, 10, (u, v) => [
          side * (1.08 + (u - .5) * .3),
          .49 + (v - .5) * .18,
          .32 + Math.sin(Math.PI * u) * .012
        ]);
        addMesh(flagGeometry, flagMaterial, 'Saudi flag concept patch · right sleeve');
        addSeam([
          [side * .93, .39, .325], [side * 1.23, .39, .325],
          [side * 1.23, .59, .325], [side * .93, .59, .325]
        ], .004, true, 'Flag patch border stitching');
      }
    });

    addMesh(createRingGeometry([
      { y: .90, width: .36, depth: .25 },
      { y: .98, width: .37, depth: .26 },
      { y: 1.10, width: .32, depth: .23 }
    ]), collarInteriorMaterial, 'Structured collar stand');
    const collarTopStitch = Array.from({ length: 32 }, (_, index) => {
      const angle = index / 32 * Math.PI * 2;
      return [Math.cos(angle) * .32, 1.09, Math.sin(angle) * .23];
    });
    addSeam(collarTopStitch, .004, true, 'Collar stand topstitch');
    [-1, 1].forEach(side => {
      const leaf = createGridGeometry(20, 12, (u, v) => {
        const topX = .025 + u * .31;
        const bottomX = .10 + u * .29;
        const x = side * THREE.MathUtils.lerp(topX, bottomX, v);
        const y = THREE.MathUtils.lerp(1.08 + u * .04, .93 + u * .03, v);
        return [x, y, frontDepthAt(x, y) + .07 + Math.sin(Math.PI * u) * Math.sin(Math.PI * v) * .012];
      });
      addMesh(leaf, trimMaterial, 'Pointed collar leaf');
      addSeam([
        [side * .03, 1.08, frontDepthAt(.03, 1.08) + .08],
        [side * .33, 1.12, frontDepthAt(.33, 1.12) + .08],
        [side * .38, 1.00, frontDepthAt(.38, 1.00) + .08],
        [side * .10, .93, frontDepthAt(.10, .93) + .08]
      ], .0045, true, 'Collar stitching');
    });

    const placket = createGridGeometry(12, 56, (u, v) => {
      const x = (u - .5) * .14;
      const y = THREE.MathUtils.lerp(-.94, .97, v);
      return [x, y, frontDepthAt(x, y) + .048];
    });
    addMesh(placket, trimMaterial, 'Front button placket');
    [-1, 1].forEach(side => {
      const points = [];
      for (let segment = 0; segment <= 20; segment++) {
        const y = THREE.MathUtils.lerp(-.91, .94, segment / 20);
        const x = side * .068;
        points.push([x, y, frontDepthAt(x, y) + .055]);
      }
      addSeam(points, .004, false, 'Placket edge stitching');
    });
    for (let y = -.76; y <= .84; y += .32) {
      const button = addMesh(
        new THREE.CylinderGeometry(.034, .034, .014, 20, 1),
        fastenerMaterial,
        'Shirt button'
      );
      button.rotation.x = Math.PI / 2;
      button.position.set(0, y, frontDepthAt(0, y) + .073);
    }

    const leftPocket = addPatch('Chest patch pocket', -.40, .48, .56, .36, shellMaterial, .032, .018);
    const rightPocket = addPatch('Chest patch pocket', .40, .48, .56, .36, shellMaterial, .032, .018);
    [leftPocket, rightPocket].forEach((pocket, index) => {
      stitchPatch(pocket, 'Chest pocket stitching');
      const flap = createGridGeometry(20, 8, (u, v) => {
        const x = pocket.centerX + (u - .5) * pocket.width * (1 - .12 * v);
        const y = pocket.centerY + pocket.height * .30 + v * pocket.height * .26;
        return [x, y, frontDepthAt(x, y) + .068 + Math.sin(Math.PI * u) * Math.sin(Math.PI * v) * .012];
      });
      addMesh(flap, trimMaterial, 'Chest pocket flap');
      addSeam([
        [pocket.centerX - pocket.width * .44, pocket.centerY + pocket.height * .30, frontDepthAt(pocket.centerX - pocket.width * .44, pocket.centerY + pocket.height * .30) + .076],
        [pocket.centerX + pocket.width * .44, pocket.centerY + pocket.height * .30, frontDepthAt(pocket.centerX + pocket.width * .44, pocket.centerY + pocket.height * .30) + .076]
      ], .0045, false, 'Pocket flap stitching');
      const fastener = addMesh(
        new THREE.CylinderGeometry(.022, .022, .012, 16, 1),
        fastenerMaterial,
        'Pocket closure button'
      );
      fastener.rotation.x = Math.PI / 2;
      fastener.position.set(
        pocket.centerX,
        pocket.centerY + pocket.height * .35,
        frontDepthAt(pocket.centerX, pocket.centerY + pocket.height * .35) + .09
      );
      if (index === 0) addSeam([
        [pocket.centerX - pocket.width * .42, pocket.centerY - pocket.height * .43, frontDepthAt(pocket.centerX - pocket.width * .42, pocket.centerY - pocket.height * .43) + .047],
        [pocket.centerX, pocket.centerY - pocket.height * .46, frontDepthAt(pocket.centerX, pocket.centerY - pocket.height * .46) + .05],
        [pocket.centerX + pocket.width * .42, pocket.centerY - pocket.height * .43, frontDepthAt(pocket.centerX + pocket.width * .42, pocket.centerY - pocket.height * .43) + .047]
      ], .004, false, 'Pocket reinforcement stitch');
    });

    const namePatch = addPatch('Hook-and-loop name panel', -.40, .84, .48, .13, nameMaterial, .04, .006);
    const unitPatch = addPatch('Hook-and-loop unit panel', .40, .84, .48, .13, unitMaterial, .04, .006);
    stitchPatch(namePatch, 'Name panel border stitching');
    stitchPatch(unitPatch, 'Unit panel border stitching');

    shirt.scale.x = .9;
    return shirt;
  };

  const createGarmentModels = (shellMaterial, trimMaterial, stitchMaterial, fastenerMaterial, nameMaterial, unitMaterial, flagMaterial, includeProceduralShirt = true) => {
    const addMesh = (group, geometry, material, name, position = [0, 0, 0], rotationY = 0) => {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.name = name;
      mesh.position.set(...position);
      mesh.rotation.y = rotationY;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
      return mesh;
    };
    const addSeam = (group, points, radius = .012) => {
      const curve = new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point)));
      addMesh(group, new THREE.TubeGeometry(curve, Math.max(12, points.length * 8), radius, 6, false), stitchMaterial, 'Topstitch');
    };
    const addPocket = (group, x, y, z, width, height, name, rotationY = 0) => {
      const halfWidth = width / 2;
      const halfHeight = height / 2;
      const pocketPoints = [
        [-halfWidth, -halfHeight], [halfWidth, -halfHeight],
        [halfWidth, halfHeight * .74], [halfWidth * .78, halfHeight],
        [-halfWidth * .78, halfHeight], [-halfWidth, halfHeight * .74]
      ];
      addMesh(group, createPanelGeometry(pocketPoints, .045), shellMaterial, `${name} pocket`, [x, y, z], rotationY);
      const flapPoints = [
        [-halfWidth * .96, -.055], [halfWidth * .96, -.055],
        [halfWidth * .86, .09], [-halfWidth * .86, .09]
      ];
      addMesh(group, createPanelGeometry(flapPoints, .03), trimMaterial, `${name} flap`, [x, y + halfHeight * .72, z + .05], rotationY);
      addSeam(group, [[x - halfWidth * .88, y - halfHeight * .72, z + .08], [x, y - halfHeight * .78, z + .09], [x + halfWidth * .88, y - halfHeight * .72, z + .08]], .008);
    };
    const shirt = includeProceduralShirt ? createTailoredFieldShirt(
      shellMaterial,
      trimMaterial,
      stitchMaterial,
      fastenerMaterial,
      nameMaterial,
      unitMaterial,
      flagMaterial
    ) : null;
    if (shirt) shirt.scale.x = .96;

    const trousers = new THREE.Group();
    trousers.name = 'Isolated field trousers concept';
    addMesh(trousers, createRingGeometry([
      { y: .18, width: .88, depth: .43 }, { y: .62, width: .94, depth: .45 },
      { y: .88, width: .91, depth: .43 }, { y: 1.03, width: 1.00, depth: .47 },
      { y: 1.24, width: 1.00, depth: .47 }, { y: 1.38, width: .94, depth: .44 }
    ]), shellMaterial, 'Trouser seat and waist');
    addMesh(trousers, createRingGeometry([
      { y: 1.23, width: 1.01, depth: .48 }, { y: 1.29, width: 1.02, depth: .49 },
      { y: 1.40, width: .96, depth: .46 }, { y: 1.45, width: .94, depth: .45 }
    ]), trimMaterial, 'Waistband');
    [-1, 1].forEach(side => {
      addMesh(trousers, createSleeveGeometry([
        new THREE.Vector3(side * .45, .68, 0),
        new THREE.Vector3(side * .48, .18, 0),
        new THREE.Vector3(side * .49, -.48, 0),
        new THREE.Vector3(side * .51, -1.18, 0),
        new THREE.Vector3(side * .52, -1.73, 0)
      ], progress => .35 - .07 * progress, progress => .37 - .075 * progress, 32, 24), shellMaterial, 'Trouser leg');
      addMesh(trousers, new THREE.CylinderGeometry(.255, .26, .12, 24, 1, true), trimMaterial, 'Trouser hem', [side * .52, -1.69, 0]);
      for (let loop = -1; loop <= 1; loop++) {
        const loopX = side * (.28 + Math.abs(loop) * .31);
        const loopPath = new THREE.CatmullRomCurve3([
          new THREE.Vector3(loopX - .045, 1.22, .40),
          new THREE.Vector3(loopX - .045, 1.40, .49),
          new THREE.Vector3(loopX + .045, 1.40, .49),
          new THREE.Vector3(loopX + .045, 1.22, .40)
        ], true, 'centripetal');
        addMesh(trousers, new THREE.TubeGeometry(loopPath, 20, .022, 6, true), trimMaterial, 'Belt loop');
      }
      addPocket(trousers, side * .72, -.03, .31, .48, .52, 'Thigh cargo');
      addMesh(trousers, createPanelGeometry([[-.30, -.14], [.30, -.14], [.27, .14], [-.27, .14]], .07), trimMaterial, 'Knee reinforcement', [side * .50, -.78, .30]);
      addSeam(trousers, [[side * .47, .70, .31], [side * .50, -.20, .34], [side * .52, -1.13, .30], [side * .52, -1.61, .26]], .012);
      addSeam(trousers, [[side * .28, .72, .36], [side * .28, .38, .39], [side * .45, .14, .40]], .01);
    });
    addMesh(trousers, createPanelGeometry([[-.065, -.34], [.065, -.34], [.065, .34], [-.065, .34]], .025), trimMaterial, 'Fly closure', [0, .73, .45]);
    addSeam(trousers, [[0, 1.27, .48], [0, .86, .51], [0, .42, .48]], .012);
    for (let x = -.72; x <= .72; x += .24) {
      if (Math.abs(x) < .24) continue;
      addMesh(trousers, new THREE.SphereGeometry(.035, 10, 8), fastenerMaterial, 'Waist closure', [x, 1.42, .49]);
    }

    const vest = new THREE.Group();
    vest.name = 'Isolated load-bearing vest concept';
    addMesh(vest, createRingGeometry([
      { y: -1.16, width: .95, depth: .40 }, { y: -.92, width: 1.03, depth: .45 },
      { y: -.22, width: 1.10, depth: .49 }, { y: .48, width: 1.12, depth: .50 },
      { y: .92, width: 1.02, depth: .46 }, { y: 1.12, width: .87, depth: .39 }
    ]), shellMaterial, 'Vest shell');
    [-1, 1].forEach(side => {
      addMesh(vest, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * .58, .92, .34),
        new THREE.Vector3(side * .58, 1.20, .24),
        new THREE.Vector3(side * .58, 1.25, -.18),
        new THREE.Vector3(side * .58, .91, -.34)
      ]), 24, .12, 12, false), trimMaterial, 'Vest shoulder strap');
      addMesh(vest, createPanelGeometry([[-.17, -.08], [.17, -.08], [.17, .08], [-.17, .08]], .025), trimMaterial, 'Side adjustment strap', [side * 1.02, -.08, .02]);
      addPocket(vest, side * .50, .40, .52, .66, .52, 'Upper utility');
      addPocket(vest, side * .55, -.34, .51, .72, .62, 'Lower utility');
      addSeam(vest, [[side * .90, .76, .35], [side * .98, .15, .41], [side * .92, -.72, .38]], .012);
    });
    addMesh(vest, createPanelGeometry([[-.052, -.94], [.052, -.94], [.052, .94], [-.052, .94]], .03), trimMaterial, 'Front closure', [0, -.02, .50]);
    for (let y = -.76; y <= .73; y += .30) {
      addMesh(vest, new THREE.SphereGeometry(.055, 12, 8), fastenerMaterial, 'Vest closure fastener', [0, y, .62]);
    }
    addSeam(vest, [[-1.00, -.96, .37], [0, -1.02, .43], [1.00, -.96, .37]], .012);
    addSeam(vest, [[-1.00, .78, .40], [0, .86, .46], [1.00, .78, .40]], .012);

    return { shirt, trousers, vest };
  };

  const prepareReferenceLayout = stage => {
    const viewer = stage.closest('.garment-3d-panel');
    const specsPanel = document.querySelector('.garment-3d-specs');
    if (!viewer || !specsPanel) return;
    document.querySelector('.frame')?.classList.add('garment-preview-frame');

    const pageHeader = document.querySelector('.pagehead');
    if (pageHeader) {
      const kicker = pageHeader.querySelector('.kicker');
      const subtitle = pageHeader.querySelector('.subhead');
      const badge = pageHeader.querySelector('[data-3d-project-badge]');
      const activeProject = window.PATNEX_PROJECTS?.activeProject?.();
      if (kicker) kicker.textContent = 'Design review / Visual';
      if (subtitle) subtitle.textContent = 'Inspect the standalone Fab shirt mesh or the existing illustrative trouser and vest concepts.';
      if (badge) badge.textContent = activeProject ? 'Project-linked appearance' : 'Illustrative concept';
    }

    const selector = viewer.querySelector('.garment-selector');
    if (selector && !selector.querySelector('.garment-selector-label')) {
      const label = document.createElement('span');
      label.className = 'garment-selector-label';
      label.textContent = 'Garment';
      selector.prepend(label);

      const icons = {
        shirt: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 4 4 2 4-2 5 4-3 3-2-2v11H8V9l-2 2-3-3z"/><path d="m8 4 4 5 4-5M12 9v9"/></svg>',
        trousers: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10l1 18h-4l-2-8-2 8H6z"/><path d="M8 6h8m-4 0v7"/></svg>',
        vest: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 3 4 2 4-2 4 4-3 4-1-2v12H8V9l-1 2-3-4z"/><path d="M10 5 9 10h6l-1-5m-2 5v10"/></svg>'
      };
      selector.querySelectorAll('[data-3d-garment]').forEach(button => {
        const icon = document.createElement('span');
        icon.className = 'garment-choice-icon';
        icon.innerHTML = icons[button.dataset['3dGarment']] || '';
        button.prepend(icon);
      });
    }

    const header = viewer.querySelector('.garment-view-hd');
    const cameraControls = header?.querySelector('.row');
    if (cameraControls && !cameraControls.classList.contains('garment-camera-controls')) {
      cameraControls.classList.add('garment-camera-controls');
      stage.append(cameraControls);
      header.classList.add('garment-view-title-hidden');
    }

    if (!stage.querySelector('[data-camera-step="-1"]')) {
      [-1, 1].forEach(direction => {
        const arrow = document.createElement('button');
        arrow.type = 'button';
        arrow.className = 'garment-camera-arrow';
        arrow.dataset['cameraStep'] = String(direction);
        arrow.setAttribute('aria-label', direction < 0 ? 'Rotate garment view left' : 'Rotate garment view right');
        arrow.textContent = direction < 0 ? '‹' : '›';
        stage.append(arrow);
      });
    }
    viewer.querySelector('.garment-view-note')?.remove();

    const extraDetails = specsPanel.querySelector('[data-3d-details]')?.closest('.panel');
    extraDetails?.remove();

    const materialPanel = specsPanel.querySelector(':scope > .panel');
    const materialBody = materialPanel?.querySelector('.panel-bd');
    if (materialPanel && materialBody && !materialPanel.matches('details')) {
      const materialAccordion = document.createElement('details');
      materialAccordion.className = 'panel garment-material-panel';
      materialAccordion.open = true;
      const summary = document.createElement('summary');
      summary.className = 'panel-hd';
      summary.innerHTML = '<h2>Material specification</h2>';
      materialAccordion.append(summary, materialBody);
      materialPanel.replaceWith(materialAccordion);
    }

    const liveMaterialPanel = specsPanel.querySelector('.garment-material-panel');
    const fabricField = liveMaterialPanel?.querySelector('[data-3d-fabric]')?.closest('.field');
    const fabricSelect = fabricField?.querySelector('[data-3d-fabric]');
    const specsBody = liveMaterialPanel?.querySelector('.panel-bd');
    specsBody?.querySelectorAll(':scope > .between').forEach(row => row.classList.add('garment-spec-row'));
    if (fabricField && fabricSelect && !fabricField.querySelector('[data-3d-fabric-preview]')) {
      const row = document.createElement('div');
      row.className = 'garment-fabric-row';
      const preview = document.createElement('span');
      preview.className = 'garment-fabric-preview';
      preview.dataset['3dFabricPreview'] = '';
      preview.setAttribute('aria-hidden', 'true');
      fabricSelect.replaceWith(row);
      row.append(fabricSelect, preview);
      Array.from(fabricSelect.options).find(option => option.value === 'ripstop')?.replaceWith(new Option('Ripstop (Military)', 'ripstop'));
    }

    const colorRow = liveMaterialPanel?.querySelector('.garment-colors');
    const camouflageField = liveMaterialPanel?.querySelector('[data-3d-camo]')?.closest('.field');
    const camouflageButton = camouflageField?.querySelector('[data-3d-camo]');
    if (colorRow && camouflageButton && !colorRow.contains(camouflageButton)) {
      camouflageButton.classList.remove('chip');
      camouflageButton.classList.add('garment-swatch', 'garment-camo-swatch');
      camouflageButton.textContent = '';
      camouflageButton.setAttribute('aria-label', 'Saudi-inspired desert camouflage');
      colorRow.prepend(camouflageButton);
      camouflageField.remove();
    }
    if (colorRow && !colorRow.querySelector('[data-3d-camo-status]')) {
      const camoStatus = document.createElement('span');
      camoStatus.className = 'tiny muted';
      camoStatus.dataset['3dCamoStatus'] = '';
      camoStatus.hidden = true;
      colorRow.append(camoStatus);
    }

    liveMaterialPanel?.querySelector('[data-3d-color-spec]')?.closest('.between')?.remove();
    liveMaterialPanel?.querySelector('[data-3d-finish-spec]')?.closest('.between')?.remove();
    const hardware = document.createElement('div');
    hardware.className = 'between small garment-spec-row';
    hardware.innerHTML = '<span class="muted">Hardware</span><b data-3d-hardware>Velcro (military grade)</b>';
    liveMaterialPanel?.querySelector('.panel-bd')?.append(hardware);
  };

  const init = async () => {
    if (initializationStarted) return;
    const stage = document.querySelector('[data-garment-3d-stage]');
    const canvas = document.querySelector('[data-garment-3d-canvas]');
    if (!stage || !canvas) return;
    prepareReferenceLayout(stage);
    initializationStarted = true;
    const loading = document.querySelector('[data-garment-3d-loading]');
    const error = document.querySelector('[data-garment-3d-error]');

    try {
      const [threeModule, controlsModule, loaderModule] = await Promise.all([
        import('three'),
        import('three/addons/controls/OrbitControls.js'),
        import('three/addons/loaders/GLTFLoader.js')
      ]);
      THREE = threeModule;
      OrbitControls = controlsModule.OrbitControls;
      const GLTFLoader = loaderModule.GLTFLoader;
      if (!THREE.WebGLRenderer || typeof OrbitControls !== 'function' || typeof GLTFLoader !== 'function') {
        throw new Error('Three.js, OrbitControls, or GLTFLoader did not provide the required viewer APIs.');
      }
      if (THREE.REVISION !== '180') {
        throw new Error(`The local GLTFLoader requires Three.js r180; found r${THREE.REVISION}.`);
      }

      const loadedGarment = await new GLTFLoader().loadAsync(
        new URL('../models/military_uniform.glb', import.meta.url).href
      );
      loadedGarment.scene.updateMatrixWorld(true);
      let shirtSource = null;
      loadedGarment.scene.traverse(object => {
        const association = loadedGarment.parser.associations.get(object);
        const meshDefinition = association && loadedGarment.parser.json.meshes[association.meshes];
        if (object.isMesh && meshDefinition?.name === 'Military_Uniform:Mesh_blinn21_0') {
          if (shirtSource) throw new Error('The FAB model contains more than one shirt mesh with the expected name.');
          shirtSource = object;
        }
      });
      if (!shirtSource) {
        const meshNames = loadedGarment.parser.json.meshes.map(mesh => mesh.name).join(', ');
        throw new Error(`The FAB model does not contain the expected Military_Uniform:Mesh_blinn21_0 mesh. Found: ${meshNames || 'no named meshes'}.`);
      }
      const shirtGeometry = shirtSource.geometry.clone();
      shirtGeometry.applyMatrix4(shirtSource.matrixWorld);
      const shirtMaterial = Array.isArray(shirtSource.material)
        ? shirtSource.material.map(material => material.clone())
        : shirtSource.material.clone();
      const shirtAssetModel = new THREE.Mesh(shirtGeometry, shirtMaterial);
      shirtAssetModel.name = 'Military_Uniform:Mesh_blinn21_0';
      shirtAssetModel.castShadow = true;
      shirtAssetModel.receiveShadow = true;
      const shirtAssetMaterials = Array.isArray(shirtMaterial) ? shirtMaterial : [shirtMaterial];

      const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;

      const scene = new THREE.Scene();
      const studioBackground = document.createElement('canvas');
      studioBackground.width = 1024;
      studioBackground.height = 1024;
      const backgroundContext = studioBackground.getContext('2d');
      if (!backgroundContext) throw new Error('Canvas 2D is unavailable for the studio background.');
      const backgroundGradient = backgroundContext.createRadialGradient(512, 430, 80, 512, 480, 720);
      backgroundGradient.addColorStop(0, '#242324');
      backgroundGradient.addColorStop(.58, '#1b1b1d');
      backgroundGradient.addColorStop(1, '#141416');
      backgroundContext.fillStyle = backgroundGradient;
      backgroundContext.fillRect(0, 0, 1024, 1024);
      const studioBackgroundTexture = new THREE.CanvasTexture(studioBackground);
      studioBackgroundTexture.colorSpace = THREE.SRGBColorSpace;
      scene.background = studioBackgroundTexture;
      const camera = new THREE.PerspectiveCamera(34, 1, .1, 100);
      const controls = new OrbitControls(camera, canvas);
      controls.enableDamping = true;
      controls.dampingFactor = .075;
      controls.enablePan = true;
      controls.minDistance = 2.4;
      controls.maxDistance = 16;
      controls.target.set(0, 0, 0);
      let cameraSaved = false;
      const clearOrbitDeltas = () => {
        if (!cameraSaved) return;
        const enableDamping = controls.enableDamping;
        controls.enableDamping = false;
        controls.reset();
        controls.reset();
        controls.enableDamping = enableDamping;
      };

      scene.add(new THREE.HemisphereLight(0xfff8ea, 0x292a2c, 2.3));
      const keyLight = new THREE.DirectionalLight(0xfff3df, 3.2);
      keyLight.position.set(4, 7, 6);
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      scene.add(keyLight);
      const fillLight = new THREE.DirectionalLight(0xb9c7d7, 1.35);
      fillLight.position.set(-5, 2, 5);
      scene.add(fillLight);
      const rimLight = new THREE.DirectionalLight(0xe77958, 1.05);
      rimLight.position.set(-4, 4, -5);
      scene.add(rimLight);

      const shadowCanvas = document.createElement('canvas');
      shadowCanvas.width = 256;
      shadowCanvas.height = 128;
      const shadowContext = shadowCanvas.getContext('2d');
      if (!shadowContext) throw new Error('Canvas 2D is unavailable for the garment contact shadow.');
      const shadowGradient = shadowContext.createRadialGradient(128, 64, 8, 128, 64, 126);
      shadowGradient.addColorStop(0, 'rgba(0,0,0,.5)');
      shadowGradient.addColorStop(.52, 'rgba(0,0,0,.32)');
      shadowGradient.addColorStop(1, 'rgba(0,0,0,0)');
      shadowContext.fillStyle = shadowGradient;
      shadowContext.fillRect(0, 0, shadowCanvas.width, shadowCanvas.height);
      const contactShadow = new THREE.Mesh(
        new THREE.PlaneGeometry(4, 2),
        new THREE.MeshBasicMaterial({
          map: new THREE.CanvasTexture(shadowCanvas),
          transparent: true,
          depthWrite: false,
          toneMapped: false
        })
      );
      contactShadow.name = 'Soft studio contact shadow';
      contactShadow.rotation.x = -Math.PI / 2;
      contactShadow.renderOrder = 1;
      scene.add(contactShadow);

      const appearance = loadAppearance();
      const fabric = fabrics[appearance.fabric] ? appearance.fabric : defaults.fabric;
      appearance.fabric = fabric;
      appearance.garment = garments[appearance.garment] ? appearance.garment : defaults.garment;
      appearance.finish = ['matte', 'washed', 'waxed'].includes(appearance.finish) ? appearance.finish : defaults.finish;
      appearance.color = colors[appearance.color] ? appearance.color : defaults.color;
      appearance.camo = Boolean(appearance.camo);
      const weaveTexture = createWeaveTexture();
      const camoTexture = createCamoTexture();
      const camoPreviewUrl = camoTexture.image.toDataURL();
      const shellMaterial = new THREE.MeshStandardMaterial({
        color: appearance.camo ? 0xffffff : appearance.color,
        roughness: .84,
        bumpMap: weaveTexture,
        bumpScale: .007,
        side: THREE.DoubleSide
      });
      const trimMaterial = new THREE.MeshStandardMaterial({
        color: 0x5c573f,
        roughness: .9,
        bumpMap: weaveTexture,
        bumpScale: .006,
        side: THREE.DoubleSide
      });
      const stitchMaterial = new THREE.MeshStandardMaterial({ color: 0xaaa07c, roughness: .92, side: THREE.DoubleSide });
      const fastenerMaterial = new THREE.MeshStandardMaterial({ color: 0x39362b, roughness: .7, side: THREE.DoubleSide });
      const models = createGarmentModels(
        shellMaterial,
        trimMaterial,
        stitchMaterial,
        fastenerMaterial,
        null,
        null,
        null,
        false
      );
      models.shirt = shirtAssetModel;
      const specsPanel = document.querySelector('.garment-3d-specs');
      if (specsPanel && !specsPanel.querySelector('[data-3d-saudi-details]')) {
        const saudiPanel = document.createElement('details');
        saudiPanel.className = 'panel garment-saudi-panel';
        saudiPanel.open = true;
        saudiPanel.innerHTML = `
          <summary class="panel-hd">
            <h2 data-3d-saudi-details-title>Saudi Military Details</h2>
          </summary>
          <div class="panel-bd grid garment-detail-list" data-3d-saudi-details></div>
        `;
        specsPanel.append(saudiPanel);
      }
      let activeModel = null;
      let fitDistance = 6;
      let cameraGoal = new THREE.Vector3(0, 0, fitDistance);
      let targetGoal = new THREE.Vector3(0, 0, 0);
      let cameraTransition = false;
      const currentOffset = new THREE.Vector3();
      const destinationOffset = new THREE.Vector3();
      const currentSpherical = new THREE.Spherical();
      const destinationSpherical = new THREE.Spherical();
      const transitionStartSpherical = new THREE.Spherical();
      const transitionStartTarget = new THREE.Vector3();
      let transitionThetaDelta = 0;
      let transitionStartedAt = 0;
      const beginCameraTransition = () => {
        currentOffset.copy(camera.position).sub(controls.target);
        destinationOffset.copy(cameraGoal).sub(targetGoal);
        transitionStartSpherical.setFromVector3(currentOffset);
        destinationSpherical.setFromVector3(destinationOffset);
        transitionThetaDelta = Math.atan2(
          Math.sin(destinationSpherical.theta - transitionStartSpherical.theta),
          Math.cos(destinationSpherical.theta - transitionStartSpherical.theta)
        );
        transitionStartTarget.copy(controls.target);
        transitionStartedAt = performance.now();
        cameraTransition = true;
      };
      controls.addEventListener('start', () => {
        cameraTransition = false;
        cameraGoal.copy(camera.position);
        targetGoal.copy(controls.target);
        document.querySelectorAll('[data-camera-view]').forEach(button => {
          button.classList.remove('active');
          button.setAttribute('aria-pressed', 'false');
        });
      });

      const applyAppearance = () => {
        const spec = fabrics[appearance.fabric];
        const finishOffsets = { matte: 0, washed: -.09, waxed: -.25 };
        const isFabShirt = activeModel === shirtAssetModel;
        const camoApplied = appearance.camo && !isFabShirt;
        if (isFabShirt) {
          shirtAssetMaterials.forEach(material => {
            if (material.color) material.color.set(appearance.color);
            if ('roughness' in material) material.roughness = Math.max(.32, spec.roughness + finishOffsets[appearance.finish]);
            material.needsUpdate = true;
          });
        } else {
          shellMaterial.map = appearance.camo ? camoTexture : null;
          shellMaterial.color.set(appearance.camo ? 0xffffff : appearance.color);
          shellMaterial.roughness = Math.max(.32, spec.roughness + finishOffsets[appearance.finish]);
          shellMaterial.bumpMap = weaveTexture;
          shellMaterial.bumpScale = appearance.fabric === 'ripstop' ? .009 : spec.bump * .7;
          shellMaterial.needsUpdate = true;
          trimMaterial.map = appearance.camo ? camoTexture : null;
          trimMaterial.color.set(appearance.camo ? 0xffffff : new THREE.Color(appearance.color).multiplyScalar(.78));
          trimMaterial.roughness = Math.min(1, shellMaterial.roughness + .05);
          trimMaterial.needsUpdate = true;
        }

        const fabricSelect = document.querySelector('[data-3d-fabric]');
        if (fabricSelect) fabricSelect.value = appearance.fabric;
        const fabricLabel = document.querySelector('label[for="3d-fabric"]');
        if (fabricLabel) fabricLabel.textContent = isFabShirt ? 'Surface preset (roughness only)' : 'Fabric';
        const badge = document.querySelector('[data-3d-material-badge]');
        if (badge) badge.textContent = isFabShirt ? 'Fab shirt · no texture maps' : spec.name;
        const weight = document.querySelector('[data-3d-weight]');
        if (weight) weight.textContent = isFabShirt ? 'Not specified' : spec.weight;
        const texture = document.querySelector('[data-3d-texture]');
        if (texture) texture.textContent = isFabShirt ? 'No texture maps embedded' : spec.texture;
        const fabricPreview = document.querySelector('[data-3d-fabric-preview]');
        if (fabricPreview) {
          fabricPreview.style.backgroundImage = camoApplied ? `url("${camoPreviewUrl}")` : 'none';
          fabricPreview.style.backgroundColor = isFabShirt ? appearance.color : '';
        }
        const colorLabel = camoApplied ? 'Saudi Desert Camo' : colors[appearance.color];
        const colorName = document.querySelector('[data-3d-color-name]');
        if (colorName) colorName.textContent = colorLabel;
        const colorSpec = document.querySelector('[data-3d-color-spec]');
        if (colorSpec) colorSpec.textContent = colorLabel;
        const finishSpec = document.querySelector('[data-3d-finish-spec]');
        if (finishSpec) finishSpec.textContent = appearance.finish[0].toUpperCase() + appearance.finish.slice(1);
        document.querySelectorAll('[data-3d-color]').forEach(button => button.classList.toggle('active', button.dataset['3dColor'] === appearance.color));
        document.querySelectorAll('[data-3d-finish]').forEach(button => button.classList.toggle('active', button.dataset['3dFinish'] === appearance.finish));
        const camoButton = document.querySelector('[data-3d-camo]');
        if (camoButton) {
          camoButton.disabled = isFabShirt;
          camoButton.title = isFabShirt ? 'Camouflage is unavailable: the supplied shirt GLB has no texture map.' : '';
          camoButton.setAttribute('aria-label', isFabShirt
            ? 'Camouflage unavailable for the Fab shirt because it has no texture map'
            : 'Saudi-inspired desert camouflage');
          camoButton.classList.toggle('active', camoApplied);
          camoButton.setAttribute('aria-pressed', String(camoApplied));
          camoButton.style.backgroundImage = camoApplied ? `url("${camoPreviewUrl}")` : 'none';
        }
        const camoStatus = document.querySelector('[data-3d-camo-status]');
        if (camoStatus) {
          camoStatus.hidden = !isFabShirt;
          camoStatus.textContent = isFabShirt ? 'No texture in asset' : '';
        }
      };

      const setCameraView = direction => {
        if (cameraSaved) {
          const currentPosition = camera.position.clone();
          clearOrbitDeltas();
          camera.position.copy(currentPosition);
          controls.target.copy(targetGoal);
          controls.update();
        }
        const directions = {
          front: new THREE.Vector3(0, 0, 1),
          back: new THREE.Vector3(0, 0, -1),
          side: new THREE.Vector3(1, 0, 0)
        };
        const viewDirection = directions[direction] || directions.front;
        cameraGoal.copy(targetGoal).addScaledVector(viewDirection, fitDistance);
        beginCameraTransition();
        document.querySelectorAll('[data-camera-view]').forEach(button => {
          const selected = button.dataset['cameraView'] === direction;
          button.classList.toggle('active', selected);
          button.setAttribute('aria-pressed', String(selected));
        });
      };

      const stepCameraView = direction => {
        const offset = camera.position.clone().sub(controls.target);
        offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), direction * Math.PI / 10);
        targetGoal.copy(controls.target);
        cameraGoal.copy(targetGoal).add(offset);
        beginCameraTransition();
        document.querySelectorAll('[data-camera-view]').forEach(button => {
          button.classList.remove('active');
          button.setAttribute('aria-pressed', 'false');
        });
      };

      const fitActiveModel = () => {
        if (!activeModel) return;
        clearOrbitDeltas();
        activeModel.updateMatrixWorld(true);
        const bounds = new THREE.Box3().setFromObject(activeModel);
        const size = bounds.getSize(new THREE.Vector3());
        const center = bounds.getCenter(new THREE.Vector3());
        targetGoal.set(center.x, center.y - size.y * .03, center.z);
        const verticalFit = size.y / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
        const horizontalFit = size.x / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * Math.max(camera.aspect, .5));
        fitDistance = Math.max(verticalFit, horizontalFit) * 1.29;
        camera.position.copy(targetGoal).add(new THREE.Vector3(0, 0, fitDistance));
        cameraGoal.copy(camera.position);
        cameraTransition = false;
        controls.target.copy(targetGoal);
        contactShadow.position.set(center.x, bounds.min.y - .035, center.z);
        contactShadow.scale.set(Math.max(.5, size.x * .40), Math.max(.22, size.x * .19), 1);
        contactShadow.material.opacity = .72;
        controls.minDistance = fitDistance * .42;
        controls.maxDistance = fitDistance * 2.5;
        controls.update();
        controls.saveState();
        cameraSaved = true;
      };

      const selectGarment = id => {
        const garment = garments[id];
        const nextModel = models[id];
        if (!garment || !nextModel) return;
        if (activeModel) scene.remove(activeModel);
        activeModel = nextModel;
        scene.add(activeModel);
        document.querySelectorAll('[data-3d-garment]').forEach(button => {
          const selected = button.dataset['3dGarment'] === id;
          button.classList.toggle('active', selected);
          button.setAttribute('aria-pressed', String(selected));
        });
        const title = document.querySelector('[data-3d-garment-title]');
        if (title) title.textContent = garment.title;
        const detailsTitle = document.querySelector('[data-3d-details-title]');
        if (detailsTitle) detailsTitle.textContent = garment.detailsTitle;
        const details = document.querySelector('[data-3d-details]');
        const saudiDetails = document.querySelector('[data-3d-saudi-details]');
        const saudiDetailsTitle = document.querySelector('[data-3d-saudi-details-title]');
        if (saudiDetails) saudiDetails.innerHTML = garment.saudiDetails.map((detail, index) =>
          `<div class="row small"><span class="garment-detail-check" aria-hidden="true">✓</span>${detail}</div>`
        ).join('');
        if (saudiDetailsTitle) saudiDetailsTitle.textContent = id === 'shirt' ? 'Asset notes' : 'Saudi Military Details';
        const hardware = document.querySelector('[data-3d-hardware]');
        if (hardware) hardware.textContent = garment.hardware;
        canvas.setAttribute('aria-label', id === 'shirt'
          ? 'Interactive isolated Fab military shirt mesh with no human body'
          : `Interactive isolated ${garment.title.toLowerCase()} concept`);
        const projectName = document.querySelector('[data-3d-project-name]');
        const activeProject = window.PATNEX_PROJECTS?.activeProject?.();
        if (projectName) projectName.textContent = `${activeProject?.name || 'Concept garment'} · ${garment.description}`;
        const projectBadge = document.querySelector('[data-3d-project-badge]');
        if (projectBadge) {
          projectBadge.textContent = activeProject
            ? 'Project-linked appearance'
            : id === 'shirt' ? 'FAB asset · shirt mesh only' : 'Illustrative concept';
        }
        appearance.garment = id;
        applyAppearance();
        fitActiveModel();
        document.querySelectorAll('[data-camera-view]').forEach(button => {
          const selected = button.dataset['cameraView'] === 'front';
          button.classList.toggle('active', selected);
          button.setAttribute('aria-pressed', String(selected));
        });
        saveAppearance(appearance);
      };

      document.querySelectorAll('[data-3d-garment]').forEach(button => {
        button.addEventListener('click', () => selectGarment(button.dataset['3dGarment']));
      });
      document.querySelectorAll('[data-camera-view]').forEach(button => {
        button.addEventListener('click', () => setCameraView(button.dataset['cameraView']));
      });
      document.querySelectorAll('[data-camera-step]').forEach(button => {
        button.addEventListener('click', () => stepCameraView(Number(button.dataset['cameraStep'])));
      });
      document.querySelector('[data-camera-reset]')?.addEventListener('click', () => {
        if (!activeModel || !cameraSaved) return;
        clearOrbitDeltas();
        cameraGoal.copy(camera.position);
        targetGoal.copy(controls.target);
        cameraTransition = false;
        document.querySelectorAll('[data-camera-view]').forEach(button => {
          const selected = button.dataset['cameraView'] === 'front';
          button.classList.toggle('active', selected);
          button.setAttribute('aria-pressed', String(selected));
        });
      });
      const fabricSelect = document.querySelector('[data-3d-fabric]');
      fabricSelect?.addEventListener('change', () => {
        if (!fabrics[fabricSelect.value]) return;
        appearance.fabric = fabricSelect.value;
        applyAppearance();
        saveAppearance(appearance);
      });
      document.querySelectorAll('[data-3d-color]').forEach(button => {
        button.addEventListener('click', () => {
          const color = button.dataset['3dColor'];
          if (!colors[color]) return;
          appearance.color = color;
          applyAppearance();
          saveAppearance(appearance);
        });
      });
      document.querySelector('[data-3d-camo]')?.addEventListener('click', () => {
        appearance.camo = !appearance.camo;
        applyAppearance();
        saveAppearance(appearance);
      });
      document.querySelectorAll('[data-3d-finish]').forEach(button => {
        button.addEventListener('click', () => {
          const finish = button.dataset['3dFinish'];
          if (!['matte', 'washed', 'waxed'].includes(finish)) return;
          appearance.finish = finish;
          applyAppearance();
          saveAppearance(appearance);
        });
      });

      selectGarment(appearance.garment);
      const projectBadge = document.querySelector('[data-3d-project-badge]');
      if (projectBadge) {
        const activeProject = window.PATNEX_PROJECTS?.activeProject?.();
        projectBadge.textContent = activeProject
          ? 'Project-linked appearance'
          : appearance.garment === 'shirt' ? 'FAB asset · shirt mesh only' : 'Illustrative concept';
      }

      const resize = () => {
        const rect = stage.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        renderer.setSize(rect.width, rect.height, false);
        camera.aspect = rect.width / rect.height;
        camera.updateProjectionMatrix();
        fitActiveModel();
      };
      const resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(stage);
      resize();
      if (loading) loading.hidden = true;

      const animate = () => {
        if (cameraTransition) {
          const progress = Math.min(1, (performance.now() - transitionStartedAt) / 720);
          const easedProgress = progress * progress * (3 - 2 * progress);
          currentSpherical.theta = transitionStartSpherical.theta + transitionThetaDelta * easedProgress;
          currentSpherical.phi = THREE.MathUtils.lerp(transitionStartSpherical.phi, destinationSpherical.phi, easedProgress);
          currentSpherical.radius = THREE.MathUtils.lerp(transitionStartSpherical.radius, destinationSpherical.radius, easedProgress);
          controls.target.lerpVectors(transitionStartTarget, targetGoal, easedProgress);
          camera.position.copy(controls.target).add(currentOffset.setFromSpherical(currentSpherical));
          if (progress === 1) {
            camera.position.copy(cameraGoal);
            controls.target.copy(targetGoal);
            cameraTransition = false;
          }
        }
        controls.update();
        renderer.render(scene, camera);
        requestAnimationFrame(animate);
      };
      animate();
    } catch (exception) {
      if (loading) loading.hidden = true;
      if (error) {
        error.hidden = false;
        error.textContent = `The garment preview could not be initialized: ${exception?.message || exception}`;
      }
      console.error('PATNEX isolated garment preview initialization failed.', exception);
    }
  };

  const startWhenStageExists = () => {
    if (!document.querySelector('[data-garment-3d-stage]') || !document.querySelector('[data-garment-3d-canvas]')) return false;
    init();
    return true;
  };

  if (!startWhenStageExists()) {
    const observer = new MutationObserver(() => {
      if (startWhenStageExists()) observer.disconnect();
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
  }
})();
