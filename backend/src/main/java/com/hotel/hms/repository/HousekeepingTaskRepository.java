package com.hotel.hms.repository;

import com.hotel.hms.domain.HousekeepingTask;
import com.hotel.hms.domain.TaskStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;

public interface HousekeepingTaskRepository extends JpaRepository<HousekeepingTask, Long> {

    long countByTaskStatus(TaskStatus status);

    long countByTaskStatusAndTaskDate(TaskStatus status, LocalDate taskDate);

    boolean existsByRoomRoomIdAndTaskStatusAndTaskIdNot(Long roomId, TaskStatus status, Long taskId);

    @Query("""
            select t from HousekeepingTask t
            join fetch t.room rm
            left join fetch t.reservation res
            order by t.taskDate desc, t.taskId desc
            """)
    List<HousekeepingTask> findAllDetailed();

    @Query("""
            select t from HousekeepingTask t
            join fetch t.room rm
            left join fetch t.reservation res
            where t.taskStatus = :status
            order by t.taskDate asc, t.taskId asc
            """)
    List<HousekeepingTask> findByStatusDetailed(@Param("status") TaskStatus status);

    @Query("""
            select t from HousekeepingTask t
            join fetch t.room rm
            left join fetch t.reservation res
            where t.room.roomId = :roomId
              and t.taskStatus in (com.hotel.hms.domain.TaskStatus.PENDING,
                                   com.hotel.hms.domain.TaskStatus.IN_PROGRESS)
            order by t.taskId desc
            """)
    List<HousekeepingTask> findOpenTasksForRoom(@Param("roomId") Long roomId);

    boolean existsByRoomRoomIdAndTaskStatusIn(Long roomId, List<TaskStatus> statuses);
}
