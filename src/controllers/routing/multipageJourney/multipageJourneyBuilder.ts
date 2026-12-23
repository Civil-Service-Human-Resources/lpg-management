import {SessionableObjectService} from '../../reporting/utils'
import {getRequest, Handler, postRequest} from '../../route'
import {MultipageResource, PageModelCreateService, Resource} from '../../models/submittableForm'
import {ClassConstructor} from 'class-transformer'
import {
	getFetchObjectFromSessionMiddleware,
	renderTemplateHandler,
	validateMultipageModelMissingGroups,
	validateSubmittedPageModelMiddleware,
} from '../../middleware/route/sessionObjectMiddleware'
import {attachReturnToOverviewMiddleware} from '../../middleware/route/multiPageObjectMiddleware'

export class MultipageJourneyBuilder<T extends MultipageResource, R extends Resource> {
	constructor(
		private baseUrl: string,
		private templatePath: string,
		private dtoConstructor: ClassConstructor<T>,
		private sessionService: SessionableObjectService<T>,
		private pageModelCreateService: PageModelCreateService<T, R>) {
	}

	private getStepUrl(slug: string) {
		return `${this.baseUrl}/${slug}`
	}

	stepHandlerGET = (urlSlug: string, startSlug: string, stepsToValidate: string[]) => {
		const middleware: Handler[] = [attachReturnToOverviewMiddleware(),
			getFetchObjectFromSessionMiddleware(this.sessionService, this.getStepUrl(startSlug),
			validateMultipageModelMissingGroups(stepsToValidate, missingGroup => this.getStepUrl(missingGroup)))]
		return getRequest(`/${urlSlug}`, renderTemplateHandler(this.templatePath, urlSlug), middleware)
	}

	stepHandlerPOST = (urlSlug: string, GETHandler: Handler, nextSlug: string, startSlug: string,
					   endSlug: string) => {
		const middleware: Handler[] = [attachReturnToOverviewMiddleware(),
			getFetchObjectFromSessionMiddleware(this.sessionService, this.getStepUrl(startSlug),
			validateSubmittedPageModelMiddleware(this.sessionService, this.dtoConstructor, GETHandler, [urlSlug]))]
		return postRequest(`/${urlSlug}`, async (req, res, next) => {
			if (req.query && req.query.returnToOverview) {
				return res.redirect(this.getStepUrl(endSlug))
			} else {
				return res.redirect(this.getStepUrl(nextSlug))
			}
		}, middleware)
	}

	startHandlerGET = (urlSlug: string) => {
		const middleware: Handler[] = [attachReturnToOverviewMiddleware(),
			getFetchObjectFromSessionMiddleware(this.sessionService)]
		return getRequest(`/${urlSlug}`, renderTemplateHandler(this.templatePath, urlSlug), middleware)
	}

	endHandlePOST = (urlSlug: string, startSlug: string, redirectOnSuccessSlug: string) => {
		const middleware: Handler = getFetchObjectFromSessionMiddleware(this.sessionService, this.getStepUrl(startSlug))
		const handler: Handler = async (req, res, next) => {
			const response = await this.pageModelCreateService.createResource(res.locals.pageModel)
			if (response.success) {
				this.sessionService.deleteObjectFromSession(req)
				if (response.message) {
					req.session!.sessionFlash = response.message
				}
				return res.redirect(`${this.baseUrl}/${response.resource.id}/${redirectOnSuccessSlug}`)
			} else {
				await renderTemplateHandler(this.templatePath, urlSlug)(req, res, next)
			}
		}
		return postRequest(`/${urlSlug}`, handler, [middleware])
	}
}