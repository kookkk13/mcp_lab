# 입사자 VM 자동 생성

입사자(JOINED) 상태인 유저를 조회하고, 해당 유저에 대해 VM을 자동 생성하는 워크플로우입니다.

## 파라미터

사용자가 전달한 인자: $ARGUMENTS

아래는 기본값이며, 파라미터가 전달되면 해당 값으로 대체합니다.
- cpu: 2 (기본값)
- memory_gb: 4 (기본값)
- disk_gb: 40 (기본값)
- guest_os: WINDOWS_9_64 (기본값)

예시: `/provision-vm cpu=4 memory_gb=8 disk_gb=60 guest_os=RHEL_8_64`

## 실행 순서

### Phase 1: 정보 수집 (자동 실행 - 사용자 확인 불필요)

아래 조회 작업은 모두 읽기 전용이므로, 사용자 확인 없이 자동으로 병렬 실행합니다.

1. **DB 조회**: postgres-mcp로 `users` 테이블에서 `status = 'JOINED'`인 유저를 조회합니다.
   - JOINED 유저가 없으면 "생성할 대상이 없습니다"로 안내하고 종료합니다.
2. **vSphere 리소스 조회**: 아래 항목을 **병렬로** 조회합니다.
   - `list_datastores` - 사용 가능한 데이터스토어
   - `list_folders` (VIRTUAL_MACHINE) - VM 폴더 목록
   - `list_hosts` - ESXi 호스트 목록
3. **vms 테이블 구조 조회**: `get_object_details`로 vms 테이블 스키마를 확인합니다.

### Phase 2: 스펙 확인 (사용자 승인 필요)

수집된 정보를 바탕으로, 각 유저별 VM 생성 계획을 **테이블 형태**로 보여줍니다.

표시 항목:
| 항목 | 값 |
|---|---|
| 대상 유저 | (이름, ID) |
| VM 이름 | `USER-{name}` (공백→하이픈) |
| CPU | (파라미터 값) |
| Memory | (파라미터 값) GB |
| Disk | (파라미터 값) GB |
| Guest OS | (파라미터 값) |
| Datastore | (여유 공간 가장 큰 데이터스토어 자동 선택, 이름 표시) |
| Folder | (사용자 지정 또는 기본값) |
| Hardware Version | VMX_19 |

이 정보를 보여준 후, **사용자에게 승인을 요청**합니다. (AskUserQuestion 사용)
- 폴더, 데이터스토어 등을 변경할 수 있는 선택지를 제공합니다.

### Phase 3: VM 생성 (승인 후 실행)

사용자가 승인하면:

1. **VM 생성**: 각 유저에 대해 vsphere-mcp `create_vm`을 호출합니다.
   - confirm: true
2. **vms 테이블 INSERT**: 생성된 VM 정보를 `vms` 테이블에 추가합니다.
   - vcenter_id: 생성된 VM의 ID
   - name: VM 이름
   - power_state: 생성 직후 상태
   - cpu, memory_gb: 설정된 스펙
   - owner_id: 해당 유저의 id (users.id)
3. **유저 상태 업데이트**: 해당 유저의 `status`를 `PROVISIONED`로 변경합니다.
4. **결과 보고**: 처리 결과를 테이블 형태로 요약합니다.

## 주의사항
- VM 생성 실패 시 해당 유저는 스킵하고 실패 내역을 보고합니다.
- 이미 PROVISIONED 상태인 유저는 대상에서 제외됩니다.
- Phase 1의 조회 작업은 읽기 전용이므로 사용자 확인 없이 실행합니다.
- Phase 2에서 반드시 사용자 승인을 받은 후에만 Phase 3을 진행합니다.
