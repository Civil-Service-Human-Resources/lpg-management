import {describe} from 'mocha'
import * as chai from 'chai'
import {expect} from 'chai'
import * as sinonChai from 'sinon-chai'
import * as sinon from 'sinon'
import {getApp} from '../../../utils/testApp'
import {CourseService} from '../../../../src/lib/courseService'
import {CourseControllerV2} from '../../../../src/controllers/course/courseControllerV2'
import {JSDOM} from 'jsdom'
import {within} from '@testing-library/dom'
import {plainToInstance} from 'class-transformer'
import {CourseOverview} from '../../../../src/csl-service/model/management/CourseOverview'
import {assertGovUKSummaryList} from '../../../utils/assert/assertGovUKSummaryList'
import {assertAudience} from '../../../utils/assert/assertAudience'
import {Status} from '../../../../src/learning-catalogue/model/status'

const session = require('supertest-session')

chai.use(sinonChai)

interface ExpCourseDetails {
	expType: string,
	expCost: string,
	expLevel: string,
	expGrades: string,
	expCourseVisibility: string,
}

function assertCourseDetails(elem: HTMLElement, exp: ExpCourseDetails) {
	assertGovUKSummaryList(elem, {
		rows: [
			{
				expKey: 'Type',
				expValue: exp.expType
			},
			{
				expKey: 'Cost',
				expValue: exp.expCost
			},
			{
				expKey: 'Level',
				expValue: exp.expLevel
			},
			{
				expKey: 'Grades',
				expValue: exp.expGrades
			},
			{
				expKey: 'Course visibility',
				expValue: exp.expCourseVisibility
			}
		]
	})
}

describe('courseControllerV2', () => {
	let courseService: sinon.SinonStubbedInstance<CourseService> = sinon.createStubInstance(CourseService)
	let controller: CourseControllerV2 = new CourseControllerV2(courseService as any)
	const app = getApp()
	app.use(controller.path, controller.buildRouter())

	describe('course overview and preview', () => {
		const sampleCourse = plainToInstance(CourseOverview, {
			"id": "courseId1",
			"title": "Test Course 1",
			"description": "Test Course description",
			"learningOutcomes": "Outcomes",
			"status": "PUBLISHED",
			"visibility": "PUBLIC",
			"type": "blended",
			"duration": 7200,
			"level": "EXPERT",
			"learningTags": [{
				"id": 1,
				"name": "Learning Tag 1"
			}],
			"grades": ["G7"],
			"areasOfWork": ["Analysis"],
			"costInPounds": 100,
			"modules": [
				{
					"id": "module1",
					"title": "Link module",
					"description": "Link module description",
					"mandatory": true,
					"associatedLearning": false,
					"type": "link",
					"duration": 3600,
					"costInPounds": 0,
					"state": null,
					"mustConfirmBooking": false
				},
				{
					"id": "module2",
					"title": "Face to face module",
					"description": "Face to face module description",
					"mandatory": true,
					"associatedLearning": false,
					"type": "face-to-face",
					"duration": 3600,
					"costInPounds": 100,
					"state": null,
					"mustConfirmBooking": false
				}
			],
			"mandatoryModuleCount": 0,
			"nextAvailableDate": "1 Jan 2027",
			"faceToFaceModuleOverviews": [
				{
					"id": "module2",
					"title": "Face to face module",
					"description": "Face to face module description",
					"mandatory": true,
					"associatedLearning": false,
					"type": "face-to-face",
					"duration": 3600,
					"costInPounds": 100,
					"mustConfirmBooking": false,
					"earliestDate": "2027-01-01T06:00:00",
					"events": [
						{
							"id": "eventId1",
							"venue": {
								"location": "Location",
								"address": "Location city",
								"capacity": 10,
								"minCapacity": 1,
								"availability": null
							},
							"dates": [
								"01 January 2027"
							]
						},
						{
							"id": "eventId2",
							"venue": {
								"location": "Location",
								"address": "Location city",
								"capacity": 10,
								"minCapacity": 1,
								"availability": null
							},
							"dates": [
								"02 January 2027",
								"03 March 2027"
							]
						}
					]
				}
			],
			"audiences": [
				{
					"id": "aud1",
					"type": "OPEN",
					"organisations": [
						"Cabinet Office (CO)"
					],
					"grades": ["G7"],
					"areasOfWork": ["Analysis"],
					"interests": [],
					"requiredBy": "",
					"frequency": null,
					"name": "CO"
				},
				{
					"id": "aud1",
					"type": "REQUIRED_LEARNING",
					"organisations": [
						"Cabinet Office (CO)"
					],
					"grades": [],
					"areasOfWork": [],
					"interests": [],
					"requiredBy": "01 Jan 2027",
					"frequency": null,
					"name": "CO REQUIRED"
				}
			]
		})
		describe('Course overview', () => {
			it('should render the course overview page', async () => {
				courseService.getCourseOverview.resolves(sampleCourse)
				const response = await session(app)
					.get('/content-management/courses/course1/overview')
					.set({"roles": 'CSL_AUTHOR,LEARNING_ARCHIVE,LEARNING_EDIT,LEARNING_CREATE'})
					.send()
				const html = new JSDOM(response.text).window.document.body
				const page = within(html)
				page.getByRole('heading', {name: 'Test Course 1'})
				page.getByRole('heading', {name: 'Course overview'})
				assertCourseDetails(html.getElementsByClassName('govuk-summary-list')[0] as HTMLElement, {
					expType: 'Blended',
					expCost: '£100',
					expLevel: 'Expert',
					expGrades: 'G7',
					expCourseVisibility: 'Public'
				})
				page.getByRole('heading', {name: 'Course events'})
				page.getByText('Only modules which allow events are shown below.')
				expect(page.getByRole('link', {name: 'Add new event'})
					.getAttribute('href')).to.eql('/content-management/courses/courseId1/modules/module2/events/')
				page.getByRole('heading', {name: 'Event details'})
				page.getByText('Location, 01 January 2027')
				page.getByText('Location, 02 January 2027')
				const expViewHrefs = [
					'/content-management/courses/courseId1/modules/module2/events-overview/eventId1',
					'/content-management/courses/courseId1/modules/module2/events-overview/eventId2'
				]
				page.getByText('This event occurs over a number of days')
				const viewRoles = page.getAllByRole('link', {name: 'View'})
				for (let i = 0; i < viewRoles.length; i++) {
					expect(viewRoles[i].getAttribute('href')).to.eql(expViewHrefs[i])
				}
				page.getByRole('heading', {name: 'Course audiences'})
				page.getByRole('heading', {name: 'CO'})
				assertAudience(html.getElementsByClassName('govuk-summary-list')[1] as HTMLElement, {
					expAudienceType: 'Open course',
					expOrganisations: 'Cabinet Office (CO)',
					expGrades: 'G7',
					expAreaOfWork: 'Analysis',
					expInterests: 'No core learning has been added',
					expRequiredLearning: 'No required learning has been added',
				})
				page.getByRole('heading', {name: 'CO REQUIRED'})
				assertAudience(html.getElementsByClassName('govuk-summary-list')[2] as HTMLElement, {
					expAudienceType: 'Required learning',
					expOrganisations: 'Cabinet Office (CO)',
					expGrades: 'No grades have been added',
					expAreaOfWork: 'No areas of work have been added',
					expInterests: 'No core learning has been added',
					expRequiredLearning: 'Deadline: 01 Jan 2027',
				})

				page.getByRole('heading', {name: 'Status'})
				page.getByText('Published')
				page.getByText('This course has been published. Any further edits will be shown immediately.')
				page.getByText('Archiving this course will stop it being listed and prevent further interactions.')
				page.getByRole('link', {name: 'Archive this course'})

				page.getByRole('heading', {name: 'Actions'})
				expect(page.getByRole('link', {name: 'Preview and edit Test Course 1'})
					.getAttribute('href')).to.eql('/content-management/courses/courseId1/preview')

				page.getByRole('heading', {name: 'Course link'})
				page.getByRole('button', {name: 'Copy link to clipboard'})
			})
			describe('Status', () => {
				it('should render the correct data when a course is archived', async () => {
					sampleCourse.status = Status.ARCHIVED
					courseService.getCourseOverview.resolves(sampleCourse)
					const response = await session(app)
						.get('/content-management/courses/course1/overview')
						.set({"roles": 'CSL_AUTHOR,LEARNING_UNARCHIVE,LEARNING_EDIT,LEARNING_CREATE'})
						.send()
					const html = new JSDOM(response.text).window.document.body
					const page = within(html)
					page.getByText('Archived')
					page.getByText('This course has been archived and is no longer available.')
					page.getByText('It may appear in a learner\'s record of completed learning, but cannot be started or resumed.')
					page.getByRole('button', {name: 'Unarchive this course'})
				})
				it('should render the correct data when a course is in draft', async () => {
					sampleCourse.status = Status.DRAFT
					courseService.getCourseOverview.resolves(sampleCourse)
					const response = await session(app)
						.get('/content-management/courses/course1/overview')
						.set({"roles": 'CSL_AUTHOR,LEARNING_PUBLISH,LEARNING_EDIT,LEARNING_CREATE'})
						.send()
					const html = new JSDOM(response.text).window.document.body
					const page = within(html)
					page.getByText('Draft')
					page.getByText('This course has not been published. You can still add events.')
					page.getByRole('button', {name: 'Publish this course'})
				})
			})
		})
		describe('Course preview', async () => {
			it('Should block access when the admin does not have learning edit', async () => {
				const response = await session(app)
					.get('/content-management/courses/course1/preview')
					.set({"roles": 'CSL_AUTHOR'})
					.send()
				expect(response.status).to.eql(401)
			})
			it('should render the course preview page', async () => {
				courseService.getCourseOverview.resolves(sampleCourse)
				const response = await session(app)
					.get('/content-management/courses/course1/preview')
					.set({"roles": 'CSL_AUTHOR,LEARNING_PUBLISH,LEARNING_EDIT,LEARNING_CREATE'})
					.send()
				const html = new JSDOM(response.text).window.document.body
				const page = within(html)
				expect(page.getByRole('link', {name: 'Title'})
					.getAttribute('href')).to.eql('/content-management/courses/title/courseId1')
				expect(page.getByRole('link', {name: 'Visibility'})
					.getAttribute('href')).to.eql('/content-management/courses/visibility/courseId1')
				expect(page.getByRole('link', {name: 'Details'})
					.getAttribute('href')).to.eql('/content-management/courses/details/courseId1')
				expect(page.getByRole('link', {name: 'Modules'})
					.getAttribute('href')).to.eql('/content-management/courses/courseId1/add-module')
				page.getByRole('heading', {name: 'Test Course 1'})
				page.getByText('Test Course description')

				page.getByRole('heading', {name: 'Link module'})
				page.getByText('Link module description')

				page.getByRole('heading', {name: 'Face to face module'})
				page.getByText('Face to face module description')

				expect(page.getByRole('button', {name: 'Return to course'})
					.getAttribute('href')).to.eql('/content-management/courses/courseId1/overview')

				const summaryRows = html.getElementsByClassName('course-summary-item')
				const exp = [
					["Topics", "Learning Tag 1"],
					["Course type", "Blended"],
					["Grades", "G7"],
					["Level", "Expert"],
					["Duration", "2 hours"],
					["Cost", "£100 (ex VAT)"],
					["Next available date", "1 Jan 2027"],
					["Primary area", "Analysis"]
				]
				for (let i = 0; i < summaryRows.length; i++) {
					const expRow = exp[i]
					const row = within(summaryRows[i] as HTMLElement)
					console.log(summaryRows[i].outerHTML)
					row.getByText(expRow[0])
					row.getByText(expRow[1])
				}
			})
		})
	})
})