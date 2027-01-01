import { loadContent } from './content.ts'

const { details, routes } = loadContent()
console.log(
  `Validated ${details.length} case studies and ${routes.length} public routes.`,
)
