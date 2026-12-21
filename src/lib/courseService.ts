import {LearningCatalogue} from '../learning-catalogue'
import {Course} from '../learning-catalogue/model/course'
import {Module} from '../learning-catalogue/model/module'
import {CslServiceClient} from '../csl-service/client'
import {CourseOverview} from '../csl-service/model/management/CourseOverview'
import {PageModelCreateService} from '../controllers/course/courseControllerV2'
import {CreateCourseModel} from '../controllers/course/models/createCourseModel'

export class CourseService implements PageModelCreateService<CreateCourseModel> {
	constructor(private learningCatalogue: LearningCatalogue,
				private cslService: CslServiceClient) {
	}

	createResource(model: CreateCourseModel): Promise<void> {
        throw new Error('Method not implemented.')
    }

	async getCourseDropdown() {
		return (await this.learningCatalogue.getCourseTypeAhead()).typeahead
	}

	async sortModules(course: Course, moduleIds: string[]): Promise<Course> {
		if (course.modules.length !== moduleIds.length) {
			throw new Error(`Course modules length(${course.modules.length}) does not match module ids length(${moduleIds.length})`)
		}

		let modules: Module[] = []

		moduleIds.forEach(id => {
			const module: Module | undefined = course.modules.find(m => {
				return m.id === id
			})

			if (module) {
				modules.push(module)
			} else {
				throw new Error(`Module (id: ${id}) not found in course (id: ${course.id})`)
			}
		})

		course.modules = modules
		await this.learningCatalogue.updateModuleOrder(course.id, modules)

		return course
	}

	async getCourseOverview(courseId: string): Promise<CourseOverview> {
		return this.cslService.getCourseOverview(courseId)
	}
}
