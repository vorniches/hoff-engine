/**
 * @typedef {{position: [number, number, number], rotation: [number, number, number], scale: number}} Transform
 * @typedef {{id: string, type: string, typeVersion: number, parentId: string|null, transform: Transform, params: Object, seed?: number, name?: string, tags?: string[]}} ObjectRecord
 * @typedef {{id: string, position: number[], target: number[], fov: number, relativeTo?: string|null, near?: number, far?: number}} SavedView
 * @typedef {{schemaVersion: 1|2, visual?: {profileId:string,profileVersion:number,overrides:Object}, id: string, name: string, seed: number, environment?: {profile: string, overrides: Object}, objects: ObjectRecord[], views: SavedView[], initialViewId: string}} SceneDocument
 * @typedef {{code: string, path: string, message: string, objectId?: string}} Diagnostic
 * @typedef {{valid: boolean, errors: Diagnostic[], document?: SceneDocument}} ValidationResult
 * @typedef {{op: 'create', object: ObjectRecord}|{op: 'update', id: string, changes: Partial<ObjectRecord>}|{op: 'remove', id: string, cascade?: boolean}|{op: 'replaceViews', views: SavedView[], initialViewId: string}|{op: 'replaceEnvironment', environment: Object}|{op: 'replaceVisual', visual: Object}} Command
 * @typedef {{generationId: number, meshId: string|number, instanceIndex?: number}} RenderLocation
 * @typedef {{type: string, typeVersion: number, schema: Object, normalize: (params: Object) => Object, generate: Function, references?: {field: string, type: string, unique: boolean}[], metadata?: Function}} Definition
 */
export {};
/**
 * @typedef {{objectId:string, anchorId:string}} AnchorReference
 * @typedef {{ownerId:string, anchorId:string, revision:number, kind:string, localFrame:Transform, worldFrame:Transform & {matrix:number[]}, capabilities:string[]}} Anchor
 * @typedef {{objectId:string, type:string, typeVersion:number, revision:number, layout:Object, anchors:Anchor[]}} SemanticSnapshot
 * @typedef {{templateId:string, templateVersion:number, namespace:string, seed:number, config:Object, parentId?:string|null, transform?:Transform, policy?:'reject'|'replace', environment?:Object}} TemplateRequest
 * @typedef {{sourceRevision:number, candidate:SceneDocument, changes:{created:string[], changed:string[], removed:string[], referenceAffected:string[], affected:string[], views:Object}, layout:Object}} ConstructionPlan
 * @typedef {{networkId:string, from:string, to:string}} RouteRequest
 * @typedef {{status:'connected'|'unreachable', revision:number, networkId:string, nodes:Object[], links:Object[], geometry:number[][], distance?:number}} RouteResult
 */
