import {Expose, Type} from 'class-transformer'
import {EventOverview} from './EventOverview'
import {moduleType} from '../../../learning-catalogue/model/course/courseTypes'

export class ModuleOverview {
	@Expose()
	public courseId: string
	public id: string
	public title: string
	public description: string
	public mandatory: boolean
	public associatedLearning: boolean
	public type: moduleType
	public duration: number
	public costInPounds: number
}

export class FaceToFaceModuleOverview extends ModuleOverview {
	@Type(() => EventOverview)
	public events: EventOverview[]
}