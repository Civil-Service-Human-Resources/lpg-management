import {NextFunction, Request, Response, Router} from 'express'
import {Route, RouteCollection} from './route'
import * as winston from 'winston'
import {getLogger} from '../utils/logger'
import {IUserRole} from '../identity/identity'
import {compoundRoleCheckMiddleware} from './middleware/roleCheckMiddleware'

export abstract class Controller {

	private _router: Router = Router()
	protected logger: winston.Logger
	protected constructor(private _path: string,
						  protected controllerName: string) {
		this.logger = getLogger(controllerName)
	}

	get router(): Router {
		return this._router
	}

	get path(): string {
		return this._path
	}

	protected getRoutes(): Route[] {
		return []
	}

	/*
	An alternative to providing routes, provide a collection of routes that can have common middleware
	 */
	protected getRouteCollections(): RouteCollection[] {
		return []
	}

	protected getRequiredRole(): IUserRole | undefined {
		return undefined
	}

	protected getControllerMiddleware(): ((req: Request, res: Response, next: NextFunction) => void)[] {
		return []
	}

	private applyRoleRestrictions() {
		const requiredRole = this.getRequiredRole()
		if (requiredRole !== undefined) {
			this.logger.debug(`Restricting controller to roles: ${requiredRole.getDescription()}`)
			this.router.use(compoundRoleCheckMiddleware(requiredRole))
		} else {
			this.logger.debug('Controller does not have any assigned roles')
		}
	}

	public buildRouter = (): Router => {
		this.logger.debug(`Registering controller '${this.controllerName}'`)
		const controllerMiddleware = this.getControllerMiddleware()
		this.applyRoleRestrictions()
		if (controllerMiddleware.length > 0) {
			this.logger.debug(`Registering ${controllerMiddleware.length} controller middleware`)
			this.router.use(controllerMiddleware)
		}
		const controllerRoutes = this.getRoutes()
		controllerRoutes.push(...this.getRouteCollections().flatMap(r => r.routes))
		this.logger.debug(`Registering ${controllerRoutes.length} controller routes`)
		for (const route of controllerRoutes) {
			this.logger.debug(`Registering endpoint ${route.method} ${this.path}${route.path}`)
			switch (route.method) {
				case 'GET':
					this.router.get(route.path, route.localMiddleware as any, route.handler as any);
					break;
				case 'POST':
					this.router.post(route.path, route.localMiddleware as any, route.handler as any);
					break;
				case 'PUT':
					this.router.put(route.path, route.localMiddleware as any, route.handler as any);
					break;
				case 'DELETE':
					this.router.delete(route.path, route.localMiddleware as any, route.handler as any);
					break;
				default:
			}
		}

		return this.router;
	};
}
