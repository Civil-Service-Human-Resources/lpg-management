import {TransformFnParams} from 'class-transformer'

export const transformIntArray = (params: TransformFnParams) => {
	return transformStringArray(params).map(s => parseInt(s))
}

export const transformStringArray = (params: TransformFnParams) => {
	if (params.value === undefined) {
		return []
	}
	if (typeof params.value === "string") {
		return [params.value]
	} else {
		return [...params.value]
	}
}