import {describe} from 'mocha'
import * as sinon from 'sinon'
import {createSubApp, getApp} from '../../../utils/testApp'
import {CourseService} from '../../../../src/lib/courseService'
import {CreateCourseController} from '../../../../src/controllers/course/createCourseController'
import * as chai from 'chai'
import {expect} from 'chai'
import * as sinonChai from 'sinon-chai'
import {createSessionableObjectService} from '../../../../src/controllers/reporting/utils'
import {CreateCourseModel} from '../../../../src/controllers/course/models/createCourseModel'
import {Express} from 'express'
import {plainToInstance} from 'class-transformer'

const session = require('supertest-session')

chai.use(sinonChai)

const sessionService = createSessionableObjectService({sessionModel: CreateCourseModel,sessionKey: 'createCourse'})

describe('createCourseController', () => {
	let courseService: sinon.SinonStubbedInstance<CourseService> = sinon.createStubInstance(CourseService)
	let controller: CreateCourseController = new CreateCourseController(courseService as any)
	const app = getApp()
	app.use(controller.path, controller.buildRouter())

	const setCourseSession = (subApp: Express, createCourseObject: CreateCourseModel) => {
		subApp.all('*', (req, res, next) => {
			sessionService.saveObjectToSession(req, createCourseObject)
			next()

		}).use(app)
	}

	describe('Page load', () => {
		it('should render the course visibility page', async () => {
			const response = await session(app)
				.get('/content-management/courses/visibility')
				.set({"roles": 'CSL_AUTHOR,LEARNING_CREATE'})
				.send()
			expect(response.status).to.eql(200)
		})
		it('should redirect to the visibility page when accessing the details page with no session', async () => {
			const response = await session(app)
				.get('/content-management/courses/details')
				.set({"roles": 'CSL_AUTHOR,LEARNING_CREATE'})
				.send()
			expect(response.status).to.eql(302)
			expect(response.headers.location).to.eql('/content-management/courses/visibility')
		})
	})
	describe('Visibility', () => {
		it('should set the course visibility', async () => {
			const agent = await session(app)
			const response = await agent
				.get('/content-management/courses/visibility')
				.set({"roles": 'CSL_AUTHOR,LEARNING_CREATE'})
				.send()
			expect(response.status).to.eql(200)
			const createResponse = await agent
				.post('/content-management/courses/visibility')
				.set({"roles": 'CSL_AUTHOR,LEARNING_CREATE'})
				.send({
					visibility: 'PUBLIC'
				})
			expect(createResponse.status).to.eql(302)
			expect(createResponse.headers.location).to.eql('/content-management/courses/title')
		})
	})
	describe('title', () => {
		it('should set the course title', async () => {
			const subApp = createSubApp()
			setCourseSession(subApp, plainToInstance(CreateCourseModel, {visibility: 'PUBLIC'}))
			const agent = await session(subApp)
			const response = await agent
				.get('/content-management/courses/title')
				.set({"roles": 'CSL_AUTHOR,LEARNING_CREATE'})
				.send()
			expect(response.status).to.eql(200)
			const createResponse = await agent
				.post('/content-management/courses/title')
				.set({"roles": 'CSL_AUTHOR,LEARNING_CREATE'})
				.send({
					title: 'Test Course'
				})
			expect(createResponse.status).to.eql(302)
			expect(createResponse.headers.location).to.eql('/content-management/courses/details')
		})
	})
	describe('details', () => {
		it('should set the course details', async () => {
			const subApp = createSubApp()
			setCourseSession(subApp, plainToInstance(CreateCourseModel, {visibility: 'PUBLIC', title: 'Test Course'}))
			const agent = await session(subApp)
			const response = await agent
				.get('/content-management/courses/details')
				.set({"roles": 'CSL_AUTHOR,LEARNING_CREATE'})
				.send()
			expect(response.status).to.eql(200)
			const createResponse = await agent
				.post('/content-management/courses/details')
				.set({"roles": 'CSL_AUTHOR,LEARNING_CREATE'})
				.send({
					description: 'Test Course description',
					shortDescription: 'Test Course short description'
				})
			expect(createResponse.status).to.eql(302)
			expect(createResponse.headers.location).to.eql('/content-management/courses/level')
		})
	})
	describe('level', () => {
		it('should set the course level', async () => {
			const subApp = createSubApp()
			setCourseSession(subApp, plainToInstance(CreateCourseModel, {visibility: 'PUBLIC', title: 'Test Course',
			description: 'Course description', shortDescription: 'Course Short Description'}))
			const agent = await session(subApp)
			const response = await agent
				.get('/content-management/courses/level')
				.set({"roles": 'CSL_AUTHOR,LEARNING_CREATE'})
				.send()
			expect(response.status).to.eql(200)
			const createResponse = await agent
				.post('/content-management/courses/level')
				.set({"roles": 'CSL_AUTHOR,LEARNING_CREATE'})
				.send({
					level: 'AWARENESS'
				})
			expect(createResponse.status).to.eql(302)
			expect(createResponse.headers.location).to.eql('/content-management/courses/overview')
		})
	})
	describe('overview', () => {
		courseService.createResource.resolves({resource: {id: 'courseId'}, success: true,
		message: {courseSuccessMessage: 'course_added_success_message'}})
		it('should create the course after viewing the overview', async () => {
			const subApp = createSubApp()
			setCourseSession(subApp, plainToInstance(CreateCourseModel, {visibility: 'PUBLIC', title: 'Test Course',
				description: 'Course description', shortDescription: 'Course Short Description', level: 'AWARENESS'}))
			const agent = await session(subApp)
			const response = await agent
				.get('/content-management/courses/overview')
				.set({"roles": 'CSL_AUTHOR,LEARNING_CREATE'})
				.send()
			expect(response.status).to.eql(200)
			const createResponse = await agent
				.post('/content-management/courses/overview')
				.set({"roles": 'CSL_AUTHOR,LEARNING_CREATE'})
				.send()
			expect(createResponse.status).to.eql(302)
			expect(createResponse.headers.location).to.eql('/content-management/courses/courseId/overview')
		})
	})
})