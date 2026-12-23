/* tslint:disable:no-var-requires */
import * as debug from 'debug'
import * as config from './config'
import {HEALTH_CHECK} from './config'
import {getLogger} from './utils/logger'
import * as express from 'express'

import {Properties} from 'ts-json-properties'
import {ApplicationContext} from './applicationContext'
import * as asyncHandler from 'express-async-handler'
import * as errorController from './lib/errorHandler'
import * as middleware from './middleware/lpgManagementMiddleware'
import {buildReportingControllers} from './report-service/builder'
import {Controller} from './controllers/controller'
import {createOAuthConfig} from './lib/http/restServiceConfigFactory'
import {buildOrganisationalUnitControllers} from './controllers/organisationalUnit/builder'
import {buildLearningTagControllers} from './learning-catalogue/service/learningTagBuilder'
import {SearchController} from './controllers/searchController'
import {SearchService} from './learning-catalogue/service/searchService'
import {CourseControllerV2} from './controllers/course/courseControllerV2'
import {CreateCourseController} from './controllers/course/createCourseController'

process.env.TZ = config.SERVER_DEFAULT_TZ
export const appInsights = require('applicationinsights')
appInsights.setup(config.APPLICATIONINSIGHTS_CONNECTION_STRING)
.setAutoCollectConsole(true)

appInsights.defaultClient.context.tags[appInsights.defaultClient.context.keys.cloudRole] = "lpg-management"
appInsights.start()


/* tslint:enable */
const logger = getLogger('server')

if (config.LOGGING_LEVEL === 'trace') {
	const originalStdErr = process.stderr.write.bind(process.stderr);
	logger.info("ENABLING TRACE LOGS")
	process.stderr.write = (chunk?: any, encodingOrCb?: string | Function, cb?: Function): boolean => {
		if (typeof chunk == 'string') {
			logger.debug(`NODE INTERNAL: ${chunk}`, encodingOrCb)
			return true
		}
		return originalStdErr(chunk, encodingOrCb, cb)
	}
	debug.enable("*")
	logger.info("TRACE LOGS ENABLED")
}

Properties.initialize()

const {PORT = 3005} = process.env
const app = express()
const ctx = new ApplicationContext()
const { xss } = require('express-xss-sanitizer')

if (HEALTH_CHECK.enabled && HEALTH_CHECK.endpoint !== undefined) {
	logger.info(`Health check listening on GET /${HEALTH_CHECK.endpoint}`)
	app.get(`/${HEALTH_CHECK.endpoint}`, (req, res) => {
		return res.status(200).send('OK')
	})
} else {
	logger.info("Health check not enabled")
}

middleware.applyAll(app)

ctx.auth.configure(app)

const searchService = new SearchService(ctx.learningCatalogue, ctx.pagination)
const searchController = new SearchController(searchService)

const learningTagControllers: Controller[] = buildLearningTagControllers(ctx.cslServiceConfig, ctx.courseService)

const reportingControllers: Controller[] = buildReportingControllers(createOAuthConfig({
	url: config.REPORT_SERVICE.url,
	timeout: config.REPORT_SERVICE.timeout,
	detailedLogs: config.REPORT_SERVICE.detailedLogs
}, ctx.auth), ctx.courseService, ctx.cslServiceClient, ctx.organisationalUnitService)

const organisationalUnitControllers: Controller[] = buildOrganisationalUnitControllers(ctx.organisationalUnitService)
const courseController = new CourseControllerV2(ctx.courseService)
const createCourseController = new CreateCourseController(ctx.courseService)

const controllers: Controller[] = [
	...reportingControllers,
	...organisationalUnitControllers,
	...learningTagControllers,
	searchController,
	courseController,
	createCourseController
]


app.use(ctx.addToResponseLocals())
app.use(ctx.courseController.router)
app.use(ctx.audienceController.router)
app.use(ctx.moduleController.router)
app.use(ctx.fileController.router)
app.use(ctx.youtubeModuleController.router)
app.use(ctx.linkModuleController.router)
app.use(ctx.faceToFaceController.router)
app.use(ctx.eventController.router)

logger.debug(`Registering ${controllers.length} controllers`)
controllers.forEach(c => {
	app.use(c.path, c.buildRouter())
})

app.use(xss())

app.get('/', function(req: any, res: any) {
	res.redirect('/content-management')
})

app.get('/sign-out', asyncHandler(ctx.auth.logout()))

app.get('/content-management', asyncHandler(ctx.homeController.index()))

app.use(errorController.handleError)

const server = app.listen(PORT, () => logger.info(`LPG Management listening on port ${PORT}`))
server.setTimeout(config.SERVER_TIMEOUT_MS)