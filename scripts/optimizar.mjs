import sharp from 'sharp'
import { readdirSync } from 'fs'
import { join, parse } from 'path'

const entrada = '../../../resources_catalogo_rgx'
const salida = './public/fotos'

for (const archivo of readdirSync(entrada)) {
  const { name } = parse(archivo)
  await sharp(join(entrada, archivo))
    .rotate()
    .resize(800, 800, { fit: 'cover' })
    .webp({ quality: 90 })
    .toFile(join(salida, `${name}.webp`))
  console.log('Listo:', name)
}