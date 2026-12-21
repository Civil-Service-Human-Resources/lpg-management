import {MultipageObject, SubmittableForm, UpdatableForm} from '../../models/submittableForm'
import {ClassConstructor} from 'class-transformer'
import {SessionableObjectService} from '../../reporting/utils'
import {Handler, HandlerWithModel, i18nRequest} from '../../route'
import {transformAndValidateSubmittableForm, validateAndMapErrors} from '../../../validators/util'
import {NextFunction, Request, Response} from 'express'
import {getLogger} from '../../../utils/logger'

const logger = getLogger('sessionObjectMiddleware')

interface PageModelMiddlewareResult<T extends SubmittableForm> {
	pageModel: T,
	returnFromMiddleware: boolean
}

export type HandlerWithModelAndResponse<T extends SubmittableForm> = (req: Request & i18nRequest, res: Response, next: NextFunction, model: T) => Promise<PageModelMiddlewareResult<T>>

export const renderTemplateHandler = (templatePath: string, urlSlug: string): Handler => {
	return async (req, res) => {
		res.render(`page/${templatePath}/${urlSlug}.njk`, {pageModel: res.locals.pageModel})
	}
}

export const validateMultipageModelMissingGroups = <T extends MultipageObject> (groupsToCheck: string[], redirectOnFailure: (missingGroup: string) => string): HandlerWithModelAndResponse<T> => {
	return async (req, res, next, pageModel) => {
		logger.debug(`Validating missing validation groups ${groupsToCheck} from page model ${JSON.stringify(pageModel)}`)
		const resp = {pageModel, returnFromMiddleware: false}
		const errors = await validateAndMapErrors(pageModel, groupsToCheck)
		console.log(errors)
		if (errors) {
			const firstError = Object.keys(errors.fields)[0]
			const url = redirectOnFailure(firstError)
			logger.debug(`Missing group: ${firstError}. Redirecting to ${url}`)
			res.redirect(redirectOnFailure(firstError))
			resp.returnFromMiddleware = true
		}
		return resp
	}
}

export const validateSubmittedPageModelMiddleware = <T extends UpdatableForm> (sessionService: SessionableObjectService<T>,
																		dtoConstructor: ClassConstructor<T>, getHandlerForFailure: HandlerWithModel<T>,
																		validationGroups?: string[]): HandlerWithModelAndResponse<T> => {
	return async (req, res, next, pageModel) => {
		let returnFromMiddleware = false
		const submittedPageModel: T = await transformAndValidateSubmittableForm(dtoConstructor, req.body, validationGroups)
		logger.debug(`Validating submitted pageModel: ${JSON.stringify(submittedPageModel)}`)
		const errors = submittedPageModel.errors
		if (errors) {
			logger.debug(`Page model is not valid. Errors: ${errors}`)
			await getHandlerForFailure(req, res, next, submittedPageModel)
			returnFromMiddleware = true
		} else {
			logger.debug(`Page model is valid. Updating existing page model ${JSON.stringify(pageModel)}`)
			pageModel.updateWithForm(pageModel, validationGroups)
			sessionService.saveObjectToSession(req, pageModel)
		}
		return {returnFromMiddleware, pageModel}
	}
}

export const getFetchObjectFromSessionMiddleware = <T extends SubmittableForm> (sessionService: SessionableObjectService<T>,
																		 redirectIfBlank?: string, ...callbackChain: HandlerWithModelAndResponse<T>[]): Handler => {
	return async (req, res, next) => {
		let pageModel: T | undefined
		if (!redirectIfBlank) {
			pageModel = sessionService.fetchOrCreateFromSession(req)
		} else {
			pageModel = sessionService.fetchObjectFromSession(req)
			if (!pageModel) {
				return res.redirect(redirectIfBlank)
			}
		}
		logger.debug(`Fetched page model, running callbackChain (${callbackChain.length})`)
		if (callbackChain) {
			for (let cb of callbackChain) {
				const result = await cb(req, res, next, pageModel)
				pageModel = result.pageModel
				if (result.returnFromMiddleware) {
					res.locals.pageModel = pageModel
					return
				}
			}
		}
		res.locals.pageModel = pageModel
		next()
	}
}