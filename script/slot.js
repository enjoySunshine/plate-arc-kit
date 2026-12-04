const Module = require("module")
const path = require("path")

const root = path.resolve(__dirname, "..")
const mapped = {
  "@jscad/modeling": path.join(root, "packages/modeling"),
  "@jscad/array-utils": path.join(root, "packages/utils/array-utils"),
  "@jscad/io-utils": path.join(root, "packages/io/io-utils")
}
const resolveFilename = Module._resolveFilename
Module._resolveFilename = function (request, parent, isMain, options) {
  if (Object.prototype.hasOwnProperty.call(mapped, request)) {
    return resolveFilename.call(this, mapped[request], parent, isMain, options)
  }
  return resolveFilename.call(this, request, parent, isMain, options)
}

const modeling = require("../packages/modeling")
const deserializerPath = require.resolve("../packages/io/dxf-deserializer/index.js")

const dxf = (body) => `0\nSECTION\n2\nENTITIES\n${body}0\nENDSEC\n0\nEOF\n`

const ellipse = (cx, cy, mx, my, ratio, start, end) => {
  let src = `0\nELLIPSE\n10\n${cx}\n20\n${cy}\n30\n0\n11\n${mx}\n21\n${my}\n31\n0\n40\n${ratio}\n`
  if (start !== undefined) src += `41\n${start}\n42\n${end}\n`
  return src
}

const read = (name, body) => {
  delete require.cache[deserializerPath]
  const deserializer = require(deserializerPath)
  const loaded = deserializer.deserialize({ output: "geometry" }, dxf(body))
  const list = (Array.isArray(loaded) ? loaded : [loaded]).filter(Boolean)
  let area = 0
  let box = [[0, 0, 0], [0, 0, 0]]
  if (list.length) {
    for (const shape of list) {
      try { area += modeling.measurements.measureArea(shape) } catch (e) { area += 0 }
    }
    const boxes = list.map((shape) => modeling.measurements.measureBoundingBox(shape))
    box = [
      [0, 1, 2].map((i) => Math.min(...boxes.map((b) => b[0][i]))),
      [0, 1, 2].map((i) => Math.max(...boxes.map((b) => b[1][i])))
    ]
  }
  console.log(name, area, JSON.stringify(box))
}

const pi = Math.PI
read("整圈", ellipse(10, 4, 5, 0, 0.5))
read("上弧", ellipse(10, 4, 5, 0, 0.5, 0, pi))
read("下弧", ellipse(10, 4, 5, 0, 0.5, pi, pi * 2))
read("右角", ellipse(10, 4, 5, 0, 0.5, 0, pi / 2))
read("跨线", ellipse(10, 4, 5, 0, 0.5, pi * 1.5, pi / 2))
read("立弧", ellipse(10, 4, 0, 5, 0.5, 0, pi))
