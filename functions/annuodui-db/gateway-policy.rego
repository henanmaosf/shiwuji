package authz.user

allow if {
    input.cloudbase.resource_type == "functions"
    startswith(input.request.path, "/v1/functions/annuodui-db")
    input.subject.auth_type in {"anonymous", "anon"}
}
