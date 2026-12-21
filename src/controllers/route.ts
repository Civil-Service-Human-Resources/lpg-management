import {NextFunction, Request, Response} from 'express'
import {validateEndpoint, ValidationOptions} from '../validators/validatorMiddleware'
import * as asyncHandler from 'express-async-handler'
import {HTTP_SETTINGS} from '../config'
import {getLogger} from '../utils/logger'
import {SubmittableForm} from './models/submittableForm'
import {IUserRole} from '../identity/identity'
import {roleCheckMiddleware} from './middleware/roleCheckMiddleware'
import {SessionableObjectService} from './reporting/utils'

const { xss } = require('express-xss-sanitizer')

const logger = getLogger('route')

export enum Method {
	GET = 'GET',
	POST = 'POST',
	PUT = 'PUT',
	DELETE = 'DELETE'
}

export type i18nRequest = Request & {i18n_texts: Object}

export type Handler = (req: Request & i18nRequest, res: Response, next: NextFunction) => void | Promise<void>

export type HandlerWithModel<T extends SubmittableForm> = (req: Request & i18nRequest, res: Response, next: NextFunction, model: T) => void | Promise<void>

export interface Route {
	path: string
	method: Method
	handler: Handler
	localMiddleware: (Handler)[]
}

export interface RouteCollection {
	routes: Route[]
}

export const createRouteCollection = (routes: Route[], middleware: (Handler)[],
							   requiredRole?: IUserRole): RouteCollection => {
	routes.forEach(r => {
		r.localMiddleware.push(...middleware)
		if (requiredRole) {
			r.localMiddleware.unshift(roleCheckMiddleware(requiredRole))
		}
	})
	return {
		routes
	}
}

const requestLoggingMiddleware = () => {
	return (req: Request, res: Response, next: NextFunction) => {
		let msg = `${req.method} request to ${req.originalUrl}`
		if (req.method === 'POST') {
			msg += ` body: ${JSON.stringify(req.body)}`
		}
		logger.debug(msg)
		return next()
	}
}

export const basicRequest = (path: string,
							 method: Method,
							 handler: Handler,
							 middleware: (Handler)[] = [],
							 isAsync: boolean = true) => {
	const localMiddleware = [xss(), ...middleware.map(m => {
		return isAsync ? asyncHandler(m) : m
	})]
	if (isAsync) {
		handler = asyncHandler(handler)
	}
	if (HTTP_SETTINGS.requestLogging) {
		localMiddleware.push(requestLoggingMiddleware())
	}
	if (path === '/') {
		path = ''
	}
	return {
		path,
		method,
		handler,
		localMiddleware
	}
}

export const getRequestWithSessionModel = <T extends SubmittableForm> (path: string,
										   sessionService: SessionableObjectService<T>,
										   template: string,
										   redirectIfSessionIsNull?: string,
										   additionalMiddleware: (Handler)[] = [],
										   isAsync: boolean = true): Route => {
	const handler: Handler = (req, res) => {
		let pageModel
		if (redirectIfSessionIsNull) {
			pageModel = sessionService.fetchObjectFromSession(req)
			if (!pageModel) {
				return res.redirect(redirectIfSessionIsNull)
			}
		} else {
			pageModel = sessionService.fetchOrCreateFromSession(req)
		}
		res.render(template, {pageModel})
	}
	return basicRequest(path, Method.GET, handler, additionalMiddleware, isAsync)
}

export const getRequest = (path: string,
							handler: Handler,
							additionalMiddleware: (Handler)[] = [],
							isAsync: boolean = true): Route => {
	return basicRequest(path, Method.GET, handler, additionalMiddleware, isAsync)
}

export const postRequest = <T> (path: string,
									handler: Handler,
									additionalMiddleware: (Handler)[] = [],
									isAsync: boolean = true): Route => {
	return basicRequest(path, Method.POST, handler, additionalMiddleware, isAsync)
}

export const postRequestWithBody = <T extends SubmittableForm> (path: string,
									  handler: Handler,
									  validationOptions: ValidationOptions<T>,
									  additionalMiddleware: (Handler)[] = [],
									  isAsync: boolean = true): Route => {
	return postRequest(path, handler, [
		asyncHandler(validateEndpoint(validationOptions)),
		...additionalMiddleware
	], isAsync)
}
