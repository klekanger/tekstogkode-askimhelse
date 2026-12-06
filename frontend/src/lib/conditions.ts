/**
 * Symptomer: conditions people look up, each linking to the treatments that can help.
 * The section stays hidden from visitors until the clinic switches on «Vis Symptomer på nettsiden» in Studio.
 * Until then, the pages answer 404 on the public host and are left out of the menu and the sitemap,
 * but editors can see them on the preview host.
 */

/** Same values and order as `CONDITION_AREAS` in `studio/schemaTypes/documents.ts`. */
export const AREAS = [
  {id: 'rygg-nakke', label: 'Rygg og nakke'},
  {id: 'hode', label: 'Hode'},
  {id: 'ledd-muskler', label: 'Ledd og muskler'},
  {id: 'svangerskap-barsel', label: 'Svangerskap og barsel'},
  {id: 'psykisk-helse', label: 'Psykisk helse'},
  {id: 'langvarige-smerter', label: 'Langvarige smerter'},
]

export function areaLabel(id: string | null | undefined): string | undefined {
  return AREAS.find((area) => area.id === id)?.label
}

/** Whether this request may see the Symptomer pages. */
export function conditionsVisible(showInMenu: boolean | null | undefined, preview: boolean): boolean {
  return showInMenu === true || preview
}

/** «1 symptom» / «4 symptomer». */
export function conditionCount(n: number): string {
  return n === 1 ? '1 symptom' : `${n} symptomer`
}
