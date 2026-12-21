import {SessionableObjectService} from '../../reporting/utils'
import {getRequest, Handler, postRequest} from '../../route'
import {MultipageObject, PageModelCreateService} from '../../models/submittableForm'
import {ClassConstructor} from 'class-transformer'
import {
	getFetchObjectFromSessionMiddleware,
	renderTemplateHandler,
	validateMultipageModelMissingGroups,
	validateSubmittedPageModelMiddleware,
} from '../../middleware/route/sessionObjectMiddleware'

export class MultipageJourneyBuilder<T extends MultipageObject> {
	constructor(
		private baseUrl: string,
		private templatePath: string,
		private dtoConstructor: ClassConstructor<T>,
		private sessionService: SessionableObjectService<T>,
		private pageModelCreateService: PageModelCreateService<T>) {
	}

	private getStepUrl(slug: string) {
		return `${this.baseUrl}/${slug}`
	}

	stepHandlerGET = (urlSlug: string, startSlug: string, stepsToValidate: string[]) => {
		const middleware: Handler = getFetchObjectFromSessionMiddleware(this.sessionService, this.getStepUrl(startSlug),
			validateMultipageModelMissingGroups(stepsToValidate, missingGroup => this.getStepUrl(missingGroup)))
		return getRequest(`/${urlSlug}`, renderTemplateHandler(this.templatePath, urlSlug), [middleware])
	}

	stepHandlerPOST = (urlSlug: string, GETHandler: Handler, nextSlug: string, startSlug: string) => {
		const middleware = getFetchObjectFromSessionMiddleware(this.sessionService, this.getStepUrl(startSlug),
			validateSubmittedPageModelMiddleware(this.sessionService, this.dtoConstructor, GETHandler, [urlSlug]))
		return postRequest(`/${urlSlug}`, async (req, res, next) => {
			return res.redirect(this.getStepUrl(nextSlug))
		}, [middleware])
	}

	startHandlerGET = (urlSlug: string) => {
		const middleware: Handler = getFetchObjectFromSessionMiddleware(this.sessionService)
		return getRequest(`/${urlSlug}`, renderTemplateHandler(this.templatePath, urlSlug), [middleware])
	}

	endHandlePOST = (urlSlug: string, startSlug: string) => {
		const middleware: Handler = getFetchObjectFromSessionMiddleware(this.sessionService, this.getStepUrl(startSlug))
		const handler: Handler = async (req, res, next) => {
			await this.pageModelCreateService.createResource(res.locals.pageModel)
		}
		return postRequest(`/${urlSlug}`, handler, [middleware])
	}
}