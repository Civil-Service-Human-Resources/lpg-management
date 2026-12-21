import {Controller} from '../../controller'
import {ClassConstructor} from 'class-transformer'
import {SessionableObjectService} from '../../reporting/utils'
import {MultipageObject, PageModelCreateService} from '../../models/submittableForm'
import {createRouteCollection, Route, RouteCollection} from '../../route'
import {MultipageJourneyBuilder} from './multipageJourneyBuilder'
import {getLogger} from '../../../utils/logger'

export type stepsType = [string, string, string, ...string[]]

const logger = getLogger("MultipageJourneyController")

export abstract class MultipageJourneyController<T extends MultipageObject> extends Controller {

	/**
	 * The url slugs that make up the journey. These must map to validation groups in the page model
	 * @protected
	 */
	protected readonly steps: stepsType
	protected readonly templatePath: string
	protected readonly dtoConstructor: ClassConstructor<T>
	protected readonly sessionService: SessionableObjectService<T>
	protected readonly pageModelCreateService: PageModelCreateService<T>


	constructor(path: string, controllerName: string, steps: stepsType, templatePath: string,
				dtoConstructor: ClassConstructor<T>,
				sessionService: SessionableObjectService<T>,
				pageModelCreateService: PageModelCreateService<T>) {
		super(path, controllerName)
		this.steps = steps
		this.templatePath = templatePath
		this.dtoConstructor = dtoConstructor
		this.sessionService = sessionService
		this.pageModelCreateService = pageModelCreateService
	}


	protected getRouteCollections(): RouteCollection[] {
		const builder = new MultipageJourneyBuilder(this.path, this.templatePath, this.dtoConstructor,
			this.sessionService, this.pageModelCreateService)
		const start = this.steps.shift()!
		const end = this.steps.pop()!
		const routes: Route[] = []
		const startGET = builder.startHandlerGET(start)
		const startPOST = builder.stepHandlerPOST(start, startGET.handler, this.steps[0], start)
		routes.push(startGET, startPOST)
		const cumulativeSteps = [start]
		for (let i = 0; i < this.steps.length; i++) {
			const step = this.steps[i]
			const nextStep = i < this.steps.length - 1 ? this.steps[i+1] : end
			logger.debug(`Building mutli page step ${step} with validation groups ${cumulativeSteps}`)
			const GET = builder.stepHandlerGET(step, start, [...cumulativeSteps])
			const POST = builder.stepHandlerPOST(step, GET.handler, nextStep, start)
			routes.push(GET, POST)
			cumulativeSteps.push(step)
		}
		logger.debug(`Building mutli page end step ${end} with validation groups ${cumulativeSteps}`)
		const endGET = builder.stepHandlerGET(end, start, cumulativeSteps)
		const endPOST = builder.endHandlePOST(end, start)
		routes.push(endGET, endPOST)
		return [createRouteCollection(routes, [], this.getRequiredRole())]
	}
}