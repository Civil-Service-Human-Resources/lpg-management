import {Controller} from '../controller'
import {createRouteCollection, getRequest, RouteCollection} from '../route'
import {learningEditRole, learningViewingRole} from '../../identity/identity'
import {Request, Response} from 'express'
import {CourseService} from '../../lib/courseService'

export class CourseControllerV2 extends Controller{

	constructor(private courseService: CourseService) {
		super('/content-management/courses', 'courseController')
		this.courseService = courseService
	}

	protected getRouteCollections(): RouteCollection[] {
		const viewEndpoints = createRouteCollection([
			getRequest('/:courseId/overview', this.courseOverview())
		], [], learningViewingRole)

		const editEndpoints = createRouteCollection([
			getRequest('/:courseId/preview', this.coursePreview())
		], [], learningEditRole)

		return [
			viewEndpoints,
			editEndpoints
		]
	}

	courseOverview() {
		return async (req: Request, res: Response) => {
			const course = await this.courseService.getCourseOverview(req.params['courseId'])
			res.render('page/course/course-overview.njk', {course})
		}
	}

	coursePreview() {
		return async (req: Request, res: Response) => {
			const course = await this.courseService.getCourseOverview(req.params['courseId'])
			course.level = 'EXPERT'
			res.render('page/course/course-preview.njk', {course})
		}
	}

}