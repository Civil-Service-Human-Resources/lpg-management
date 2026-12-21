import {MultipageJourneyController} from '../routing/multipageJourney/multipageJourneyController'
import {CreateCourseModel} from './models/createCourseModel'
import {createSessionableObjectService} from '../reporting/utils'
import {CourseService} from '../../lib/courseService'
import {IUserRole, learningCreateRole} from '../../identity/identity'

export class CreateCourseController extends MultipageJourneyController<CreateCourseModel> {

	protected getRequiredRole(): IUserRole | undefined {
		return learningCreateRole
	}

	constructor(courseService: CourseService) {
		super("/content-management/courses", "CreateCourseController",
			['visibility', 'title', 'details', 'level', 'overview'], "course",
			CreateCourseModel,
			createSessionableObjectService({sessionModel: CreateCourseModel,sessionKey: 'createCourse'}),
			courseService)
	}
}