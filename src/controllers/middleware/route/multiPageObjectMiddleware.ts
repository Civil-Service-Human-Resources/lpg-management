import {Handler} from '../../route'

export const attachReturnToOverviewMiddleware = (): Handler => {
	return async (req, res, next) => {
		if (req.query.returnToOverview) res.locals.returnToOverview = true
		next()
	}
}